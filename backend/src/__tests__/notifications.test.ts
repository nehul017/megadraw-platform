import { createServer } from "node:http";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import request from "supertest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { io, type Socket } from "socket.io-client";
import { allowedOrigins, env } from "../config/env";
import { Announcement } from "../models/announcement.model";
import { Draw } from "../models/draw.model";
import { Notification } from "../models/notification.model";
import { Participant } from "../models/participant.model";
import { Session } from "../models/session.model";
import { Table } from "../models/table.model";
import { User } from "../models/user.model";
import { app } from "../server";
import { sendEmail, sendPasswordResetEmail, sendVerificationEmail } from "../services/email.service";
import { broadcast, notify, sendUpcomingReminders } from "../services/notify.service";
import { signAccessToken } from "../services/token.service";
import { createSocketServer } from "../sockets";
import { emitDrawEvent, emitTableEvent } from "../sockets/emit";

async function member(name: string, inApp = true, email = false) {
  const user = await User.create({
    fullName: name, username: name, email: `${name}@example.test`,
    passwordHash: "unused", mobileNumber: "+15550102030", termsAcceptedAt: new Date(),
    notificationPreferences: { email, inApp },
  });
  const jti = randomUUID();
  await Session.create({
    userId: user._id, jti, refreshTokenHash: randomUUID(),
    expiresAt: new Date(Date.now() + 600_000),
  });
  const id = user._id.toString();
  const token = signAccessToken({ sub: id, jti, role: "user", emailVerified: false }, 600);
  const csrf = "a".repeat(48);
  const headers = {
    Cookie: `${env.COOKIE_NAME}=${token}; ${env.CSRF_COOKIE_NAME}=${csrf}`,
    Origin: allowedOrigins[0], "x-csrf-token": csrf,
  };
  return { id, headers, jti };
}

async function schedule(slug: string, visibility: "public" | "unlisted" = "public") {
  const scheduledAt = new Date(Date.now() + 600_000);
  const table = await Table.create({
    name: slug, slug, visibility, summary: "Test table", maxParticipants: 10,
    winnerCount: 1, drawScheduledAt: scheduledAt,
  });
  const draw = await Draw.create({
    tableId: table._id, identifier: slug, scheduledAt, winnerCountSnapshot: 1,
  });
  return { tableId: table._id.toString(), drawId: draw._id.toString() };
}

const clients: Socket[] = [];
let sockets: ReturnType<typeof createSocketServer> | undefined;

async function startSockets() {
  const http = createServer();
  sockets = createSocketServer(http);
  http.listen(0, "127.0.0.1");
  await once(http, "listening");
  const address = http.address();
  if (!address || typeof address === "string") throw new Error("No socket address");
  return (Cookie = "") => {
    const client = io(`http://127.0.0.1:${address.port}`, {
      extraHeaders: { Cookie, Origin: allowedOrigins[0] },
      autoConnect: false, reconnection: false, transports: ["websocket"],
    });
    clients.push(client);
    return client;
  };
}

function event(client: Socket, name: string) {
  return new Promise<unknown>((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error(`No ${name} event`)), 5000);
    client.once(name, value => {
      clearTimeout(timeout);
      resolve(value);
    });
  });
}

function mockProvider() {
  const post = vi.fn<typeof fetch>().mockImplementation(async () => new Response(null, { status: 202 }));
  vi.stubGlobal("fetch", post);
  vi.stubEnv("NODE_ENV", "development");
  vi.stubEnv("EMAIL_API_KEY", "test-only");
  vi.stubEnv("EMAIL_PROVIDER_URL", "https://mail.invalid/send");
  vi.stubEnv("EMAIL_FROM", "notify@example.test");
  return post;
}

afterEach(async () => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  clients.splice(0).forEach(client => client.disconnect());
  await sockets?.close();
  sockets = undefined;
});

describe("MegaDraw notifications", () => {
  it("uses published templates, persists preferences and delivers broadcast only on enabled channels", async () => {
    const alice = await member("alice");
    const bob = await member("bob", false, true);
    await member("muted", false, false);
    await Announcement.create({
      kind: "template", key: "system", published: true, editor: alice.id,
      title: "News: {{title}}", body: "{{title}} — {{body}}",
    });
    const post = mockProvider();
    expect(await broadcast("Hello", "New tables", "//outside.invalid")).toBe(2);
    const list = await request(app).get("/api/v1/me/notifications").set(alice.headers).expect(200);
    expect(list.body.data).toMatchObject({
      unread: 1, preferences: { email: false, inApp: true },
      items: [{ title: "News: Hello", body: "Hello — New tables", href: null }],
    });
    expect(post).toHaveBeenCalledTimes(1);
    expect(JSON.parse(String(post.mock.calls[0][1]?.body))).toMatchObject({
      to: ["bob@example.test"], subject: "MegaDraw · News: Hello", text: "Hello — New tables",
    });
    expect(await Notification.countDocuments({ userId: bob.id })).toBe(0);
    await request(app).patch("/api/v1/me/profile").set(alice.headers)
      .send({ notificationPreferences: { inApp: false } }).expect(200);
    expect(await notify(alice.id, "table", "Joined", "Table joined")).toBe(false);
    expect(await Notification.countDocuments()).toBe(1);
  });

  it("encodes account links, rejects non-HTTPS endpoints and redacts provider errors", async () => {
    const post = mockProvider();
    const errors = vi.spyOn(console, "error").mockImplementation(() => undefined);
    await sendVerificationEmail("user@example.test", "fake&value");
    await sendPasswordResetEmail("user@example.test", "fake&value");
    expect(post.mock.calls.map(([, init]) => String(init?.body))).toEqual([
      expect.stringContaining("/verify-email?token=fake%26value"),
      expect.stringContaining("/reset-password?token=fake%26value"),
    ]);
    post.mockResolvedValueOnce(new Response("private provider details", { status: 429 }));
    expect(await sendEmail("user@example.test", "Title", "private")).toBe(false);
    vi.stubEnv("EMAIL_PROVIDER_URL", "http://mail.invalid/send");
    expect(await sendEmail("user@example.test", "Title", "private")).toBe(false);
    expect(post).toHaveBeenCalledTimes(3);
    expect(JSON.stringify(errors.mock.calls)).not.toMatch(/private|example.test|fake&value|test-only/);
  });

  it("sends a single upcoming reminder across concurrent scans, including email-only members", async () => {
    const { tableId, drawId } = await schedule("soon");
    const first = await member("first");
    const second = await member("second", false, true);
    const third = await member("third");
    await Participant.create([
      { tableId, userId: first.id }, { tableId, userId: second.id },
      { tableId, userId: third.id, status: "withdrawn" },
    ]);
    const post = mockProvider();
    await sendUpcomingReminders(new Date(Date.now() - 60 * 60_000));
    expect(await Notification.countDocuments()).toBe(0);
    await Promise.all([sendUpcomingReminders(), sendUpcomingReminders()]);
    await sendUpcomingReminders();
    expect(await Notification.countDocuments()).toBe(1);
    expect(await Notification.exists({ userId: first.id, href: `/draws/${drawId}` })).toBeTruthy();
    expect(post).toHaveBeenCalledTimes(1);
  });

  it("isolates user badges, read operations and revoked sessions", async () => {
    const owner = await member("owner");
    const other = await member("other");
    const open = await startSockets();
    const client = open(owner.headers.Cookie);
    const outsider = open(other.headers.Cookie);
    const received = vi.fn();
    outsider.on("user:notification", received);
    await Promise.all([client, outsider].map(socket => event(socket.connect(), "connect")));
    outsider.emit("subscribe:user", { userId: owner.id });
    const incoming = event(client, "user:notification");
    await notify(owner.id, "security", "Account updated", "Your settings changed.");
    expect(await incoming).toMatchObject({ unread: 1, item: { category: "security" } });
    const item = await Notification.findOne({ userId: owner.id }).orFail();
    const route = `/api/v1/me/notifications/${item._id}/read`;
    await request(app).patch(route).set(other.headers).expect(404);
    const read = event(client, "user:notification");
    await request(app).patch(route).set(owner.headers).expect(200);
    expect(await read).toMatchObject({ unread: 0, readId: String(item._id) });
    const all = event(client, "user:notification");
    await request(app).patch("/api/v1/me/notifications/read-all").set(owner.headers).expect(200);
    expect(await all).toMatchObject({ unread: 0, readId: "all" });
    await Session.updateOne({ jti: owner.jti }, { revokedAt: new Date() });
    const disconnected = event(client, "disconnect");
    await notify(owner.id, "system", "News", "More news");
    await disconnected;
    expect(received).not.toHaveBeenCalled();
    await expect(event(client.connect(), "connect_error")).resolves.toMatchObject({ message: "Session expired" });
  });

  it("streams public occupancy, clock, status and publication without private draw data", async () => {
    const ids = await schedule("visible");
    const hidden = await schedule("hidden", "unlisted");
    const open = await startSockets();
    const client = open();
    const clock = event(client, "server:time");
    client.connect();
    expect(await clock).toMatchObject({ serverTime: expect.any(Number) });
    for (const room of ["table", "draw"]) {
      const subscribe = (payload: unknown) => client.timeout(5000).emitWithAck(`subscribe:${room}`, payload);
      expect(await subscribe(hidden)).toEqual({ ok: false });
      expect(await subscribe({})).toEqual({ ok: false });
      const snapshot = event(client, `${room}:snapshot`);
      expect(await subscribe(ids)).toEqual({ ok: true });
      expect(await snapshot).toMatchObject({ tableId: ids.tableId, serverTime: expect.any(Number) });
    }
    await Table.updateOne({ _id: ids.tableId }, { currentParticipants: 1 });
    const joined = event(client, "table:participant_joined");
    await emitTableEvent(ids.tableId, "table:participant_joined", { userId: "private" });
    expect(await joined).toMatchObject({ currentParticipants: 1, status: "open" });
    expect(await joined).not.toHaveProperty("userId");
    await Table.updateOne({ _id: ids.tableId }, { status: "completed" });
    const updated = event(client, "table:updated");
    await emitTableEvent(ids.tableId, "table:updated");
    expect(await updated).toMatchObject({ status: "completed" });
    await Draw.updateOne({ _id: ids.drawId }, { $set: { status: "published", publishedAt: new Date() } });
    const published = event(client, "draw:published");
    await emitDrawEvent(ids.drawId, ids.tableId, "draw:published", { frozen: "private" });
    expect(await published).toMatchObject({ ...ids, status: "published" });
    expect(await published).not.toHaveProperty("frozen");
  });
});
