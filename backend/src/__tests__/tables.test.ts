import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../server";
import { Table } from "../models/table.model";
import { User } from "../models/user.model";
import { Session } from "../models/session.model";
import { Draw } from "../models/draw.model";
import { Participant } from "../models/participant.model";
import { MemberPreference } from "../models/member-preference.model";
import { PlatformSettings } from "../models/platform-settings.model";
import { Notification } from "../models/notification.model";
import { AuditLog } from "../models/audit-log.model";
import { signAccessToken } from "../services/token.service";
import { allowedOrigins, env } from "../config/env";
import { syncTableRegistrations } from "../services/table.service";

async function actor(name: string, role: "user" | "admin" = "user") {
  const user = await User.create({
    fullName: `Member ${name}`, username: name, email: `${name}@example.com`, role,
    mobileNumber: "5550000000", passwordHash: "test", termsAcceptedAt: new Date(),
    ageConfirmed: true, confirmedMinAge: 18, emailVerified: true, jurisdiction: "US",
    notificationPreferences: { email: false, inApp: true },
  });
  const jti = user.id;
  await Session.create({ userId: user._id, jti, refreshTokenHash: jti, expiresAt: new Date(Date.now() + 600000) });
  const token = signAccessToken({ sub: user.id, jti, role, emailVerified: true }, 600);
  const csrf = "a".repeat(48);
  const headers = {
    Origin: allowedOrigins[0], "x-csrf-token": csrf,
    Cookie: `${env.COOKIE_NAME}=${token}; ${env.CSRF_COOKIE_NAME}=${csrf}`,
  };
  return {
    user,
    get: (path: string) => request(app).get(`/api/v1${path}`).set(headers),
    post: (path: string) => request(app).post(`/api/v1${path}`).set(headers),
    patch: (path: string) => request(app).patch(`/api/v1${path}`).set(headers),
    delete: (path: string) => request(app).delete(`/api/v1${path}`).set(headers),
  };
}

async function seedPublicTable() {
  return Table.create({
    name: "Vitest Hall",
    slug: "vitest-hall",
    summary: "Automated test table.",
    maxParticipants: 50,
    currentParticipants: 0,
    winnerCount: 10,
    status: "open",
    registrationOpen: true,
    drawScheduledAt: new Date(Date.now() + 86_400_000),
    visibility: "public",
    participationMode: "free",
    isSample: false,
  });
}

describe("GET /api/v1/tables", () => {
  it("returns a paginated list of public tables", async () => {
    await seedPublicTable();

    const res = await request(app).get("/api/v1/tables");
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.items).toHaveLength(1);
    expect(res.body.data.items[0].slug).toBe("vitest-hall");
    expect(res.body.data.pagination.total).toBe(1);
  });

  it("supports search", async () => {
    await Table.create({
      name: "Alpha",
      slug: "alpha",
      summary: "a",
      maxParticipants: 10,
      winnerCount: 1,
      status: "open",
      registrationOpen: true,
      drawScheduledAt: new Date(Date.now() + 86_400_000),
      visibility: "public",
      participationMode: "free",
      isSample: false,
    });
    await Table.create({
      name: "Beta",
      slug: "beta",
      summary: "b",
      maxParticipants: 10,
      winnerCount: 1,
      status: "open",
      registrationOpen: true,
      drawScheduledAt: new Date(Date.now() + 86_400_000),
      visibility: "public",
      participationMode: "free",
      isSample: false,
    });

    const res = await request(app).get("/api/v1/tables?search=alph");
    expect(res.status).toBe(200);
    expect(res.body.data.items).toHaveLength(1);
    expect(res.body.data.items[0].slug).toBe("alpha");
  });
});

describe("GET /api/v1/stats", () => {
  it("returns platform statistics", async () => {
    const res = await request(app).get("/api/v1/stats");
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.stats).toBeDefined();
    expect(res.body.data.stats).toEqual({
      registeredUsers: 0, activeTables: 0, completedDraws: 0, totalWinners: 0, isSample: false,
    });
  });
});

describe("table lifecycle", () => {
  const path = "/tables/vitest-hall";
  const future = (minutes: number) => new Date(Date.now() + minutes * 60000).toISOString();
  const details = () => ({
    name: "Vitest Hall", summary: "Public test table", featured: true, maxParticipants: 7,
    winnerCount: 1, drawScheduledAt: future(60),
  });

  it("displays the agreed rules and protects them while a seat is held", async () => {
    const admin = await actor("admin", "admin");
    const member = await actor("member");
    const rules = "One demonstration seat per member.";
    const created = await admin.post("/admin/tables").send({...details(),rules}).expect(201);
    const id = created.body.data.table.id;
    expect((await member.get(path)).body.data.table.rules).toBe(rules);
    await member.post(`${path}/join`).expect(200);
    await admin.patch(`/admin/tables/${id}`).send({rules:"Different terms."}).expect(409);
    expect((await Table.findById(id))?.rules).toBe(rules);
  });

  it("accepts table IDs and slugs without changing visibility or duplicate checks", async () => {
    const member = await actor("member");
    const table = await seedPublicTable();
    const byId = `/tables/${table.id}`;
    expect((await member.get(byId).expect(200)).body.data.table.slug).toBe(table.slug);
    await member.post(`${byId}/join`).expect(200);
    await member.post(`${path}/join`).expect(409);
    await member.get(`${byId}/participants`).expect(200);
    await member.post(`${byId}/leave`).expect(200);
    await Table.updateOne({ _id: table.id }, { status: "draft", registrationOpen: false });
    await member.get(byId).expect(404);
  });

  it("only lets staff release suspended seats before close with a recorded reason", async () => {
    const admin = await actor("admin", "admin");
    const member = await actor("member");
    const table = await seedPublicTable();
    await member.post(`${path}/join`).expect(200);
    const seat = await Participant.findOne({ tableId: table.id }).orFail();
    const url = `/admin/tables/${table.id}/participants/${seat.id}/release`;
    const reason = "Account suspension confirmed";
    await member.post(url).send({ reason }).expect(403);
    await admin.post(url).send({ reason }).expect(409);
    await User.updateOne({ _id: member.user.id }, { isActive: false, suspendedAt: new Date() });
    await admin.post(url).send({ reason: " " }).expect(400);
    const panel = await admin.get(`/admin/tables/${table.id}/participants`).expect(200);
    expect(panel.body.data.items[0].canRelease).toBe(true);
    await Table.updateOne({ _id: table.id }, { status: "closed", registrationOpen: false });
    await admin.post(url).send({ reason }).expect(409);
    await Table.updateOne({ _id: table.id }, { status: "open", registrationOpen: true });
    await admin.post(url).send({ reason }).expect(200);
    await admin.post(url).send({ reason }).expect(404);
    expect(await Notification.countDocuments({ userId: member.user.id, title: "Seat released" })).toBe(1);
    expect((await Table.findById(table.id))?.currentParticipants).toBe(0);
    expect(await AuditLog.countDocuments({
      actorId: admin.user.id, action: "table.seat.released", "metadata.reason": reason,
    })).toBe(1);
  });

  it("publishes immediately, keeps the draw in sync, and excludes paid tables", async () => {
    const admin = await actor("admin", "admin");
    const member = await actor("member");
    const response = await admin.post("/admin/tables").send(details()).expect(201);
    const { id, status } = response.body.data.table;
    expect(status).toBe("open");
    const drawScheduledAt = future(90);
    await admin.patch(`/admin/tables/${id}`).send({ drawScheduledAt, winnerCount: 3 }).expect(200);
    expect(await Draw.exists({ tableId: id, scheduledAt: new Date(drawScheduledAt), winnerCountSnapshot: 3 })).toBeTruthy();
    expect((await member.get("/tables?available=true&maxCapacity=7")).body.data.items).toHaveLength(1);
    await admin.patch(`/admin/tables/${id}`).send({ participationMode: "paid" }).expect(400);
    await Table.updateOne({ _id: id }, { participationMode: "paid" });
    expect((await member.get("/tables")).body.data.items).toHaveLength(0);
    await member.get(path).expect(404);
    await member.post(`${path}/join`).expect(404);
    expect(await Participant.countDocuments({ tableId: id })).toBe(0);
  });

  it("keeps drafts private, validates edits, publishes once and cancels via the draw", async () => {
    const admin = await actor("admin", "admin");
    await admin.post("/admin/tables").send({ ...details(), participationMode: "paid" }).expect(400);
    await admin.post("/admin/tables").send({ ...details(), registrationClosesAt: future(90) }).expect(400);
    const created = await admin.post("/admin/tables").send({ ...details(), status: "draft" }).expect(201);
    const tableId = created.body.data.table.id;
    const url = `/admin/tables/${tableId}`;
    await admin.get(path).expect(404);
    await admin.get(`${path}/participants`).expect(404);
    expect(await Draw.countDocuments({ tableId })).toBe(0);
    expect((await admin.get("/admin/tables?status=draft")).body.data.items).toHaveLength(1);
    await admin.patch(url).send({ status: "completed" }).expect(400);
    await admin.patch(url).send({ status: "open", registrationOpensAt: future(10) }).expect(200);
    expect((await admin.get("/tables?status=upcoming&featured=true")).body.data.items).toHaveLength(1);
    await admin.post(`${url}/open`).expect(409);
    await admin.patch(url).send({ registrationOpensAt: null, status: "open", winnerCount: 2 }).expect(200);
    await admin.post(`${url}/close`).expect(200);
    await admin.post(`${url}/open`).expect(200);
    expect(await Draw.countDocuments({ tableId, winnerCountSnapshot: 2 })).toBe(1);
    await admin.post(`${url}/cancel`).send({ reason: " " }).expect(400);
    await admin.post(`${url}/cancel`).send({ reason: "Schedule changed" }).expect(200);
    expect(await Draw.exists({ tableId, status: "cancelled" })).toBeTruthy();
    expect(await AuditLog.exists({ entityId: tableId, action: "admin.table.cancel" })).toBeTruthy();
    await admin.post(`${url}/open`).expect(409);
    await admin.get(path).expect(404);
    await admin.delete(url).expect(409);
    const second = await admin.post("/admin/tables").send({ ...details(), status: "draft" }).expect(201);
    await admin.delete(`/admin/tables/${second.body.data.table.id}`).expect(200);
  });

  it("filters by visibility, treats search as text and advances timed registrations", async () => {
    const table = await seedPublicTable();
    const member = await actor("member");
    await Table.updateOne({ _id: table._id }, { visibility: "unlisted", registrationOpensAt: future(5) });
    expect((await member.get("/tables")).body.data.items).toHaveLength(0);
    expect((await member.get(path)).body.data.table.status).toBe("upcoming");
    await member.post(`${path}/join`).expect(409);
    await Table.updateOne({ _id: table._id }, { visibility: "public", registrationOpensAt: future(-5) });
    expect((await member.get("/tables?search=%5B")).body.data.items).toHaveLength(0);
    await member.post(`${path}/join`).expect(200);
    await Table.updateOne({ _id: table._id }, { registrationClosesAt: future(-1) });
    await syncTableRegistrations();
    expect((await member.get(path)).body.data.table.status).toBe("closed");
    await member.post(`${path}/leave`).expect(409);
    await member.get(`/admin/tables/${table.id}/participants`).expect(403);
  });

  it("checks verification, age, jurisdiction, maintenance and participation breaks on the server", async () => {
    await seedPublicTable();
    const member = await actor("member");
    const join = () => member.post(`${path}/join`);
    await User.updateOne({ _id: member.user._id }, { emailVerified: false });
    await join().expect(403);
    const policy = await PlatformSettings.create({ key: "singleton", requireEmailVerification: false, minAge: 21 });
    await join().expect(403);
    await policy.updateOne({ minAge: 18, jurisdictionsBlocked: ["US"] });
    await join().expect(403);
    await policy.updateOne({ jurisdictionsBlocked: [], maintenanceMode: true });
    await join().expect(503);
    await policy.updateOne({ maintenanceMode: false });
    await MemberPreference.create({ userId: member.user._id, pausedUntil: future(30) });
    await join().expect(403);
    await MemberPreference.deleteMany({});
    await join().expect(200);
    expect(await Notification.countDocuments({ userId: member.user._id, category: "table" })).toBe(1);
  });

  it("does not overbook and allows one withdrawal and re-entry on a full table", async () => {
    const table = await seedPublicTable();
    await Table.updateOne({ _id: table._id }, { maxParticipants: 7, winnerCount: 1 });
    await Participant.init();
    const members = await Promise.all(Array.from({ length: 12 }, (_, index) => actor(`user${index}`)));
    const join = () => members[0].post(`${path}/join`);
    const race = await Promise.all(Array.from({ length: 6 }, join));
    expect(race.map((result) => result.status).sort()).toEqual([200, 409, 409, 409, 409, 409]);
    expect((await Table.findById(table.id))?.currentParticipants).toBe(1);
    const rush = await Promise.all(members.slice(1).map((member) => member.post(`${path}/join`)));
    expect(rush.filter((r) => r.status === 200)).toHaveLength(6);
    expect(rush.filter((r) => r.status === 409)).toHaveLength(5);
    expect((await Table.findById(table.id))?.status).toBe("full");
    const leave = () => members[0].post(`${path}/leave`);
    const leaves = await Promise.all([leave(), leave()]);
    expect(leaves.map((r) => r.status).sort()).toEqual([200, 404]);
    expect((await Table.findById(table.id))?.status).toBe("almost_full");
    await join().expect(200);
    expect(await Participant.countDocuments({ tableId: table._id })).toBe(7);
    expect(await Participant.countDocuments({ tableId: table._id, status: "active" })).toBe(7);
    expect((await Table.findById(table.id))?.currentParticipants).toBe(7);
    const admin = await actor("admin", "admin");
    const roster = await admin.get(`/admin/tables/${table.id}/participants?search=user0`).expect(200);
    expect(roster.body.data.items).toHaveLength(1);
    await admin.patch(`/admin/tables/${table.id}`).send({ maxParticipants: 6 }).expect(400);
  });
});
