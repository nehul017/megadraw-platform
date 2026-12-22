import cookieParser from "cookie-parser";
import express from "express";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { allowedOrigins, env } from "../config/env";
import { csrfProtection } from "../middleware/csrf";
import { errorHandler } from "../middleware/error-handler";
import { sanitizeRequest } from "../middleware/sanitize";
import { AuditLog } from "../models/audit-log.model";
import { Notification } from "../models/notification.model";
import { Session } from "../models/session.model";
import { SupportTicket } from "../models/support-ticket.model";
import { User } from "../models/user.model";
import { supportRouter } from "../routes/support.routes";
import { signAccessToken } from "../services/token.service";
import type { UserRole } from "../types/user";
import { createId, createRawToken, hashToken } from "../utils/crypto";

const app = express();
app.set("trust proxy", 1);
app.use(express.json(), cookieParser(), sanitizeRequest, csrfProtection);
app.use("/api/v1/support", supportRouter);
app.use(errorHandler);
const base = "/api/v1/support";
const csrf = createRawToken(24);
const origin = { Origin: allowedOrigins[0], Cookie: `${env.CSRF_COOKIE_NAME}=${csrf}`, "x-csrf-token": csrf };
const question = { topic: "draws", subject: "Draw schedule", message: "When will my result be available?" };
const contact = { ...question, name: "Alex Guest", email: "guest@example.com" };

async function account(role: UserRole = "user", email = `${role}-${createId()}@example.com`) {
  const user = await User.create({
    email, role, username: createId(), fullName: "Ticket tester", mobileNumber: "12345678",
    passwordHash: "unused", termsAcceptedAt: new Date(), emailVerified: true, notificationPreferences: { email: false },
  });
  const jti = createId();
  await Session.create({
    jti, userId: user._id, refreshTokenHash: hashToken(createId()), expiresAt: new Date(Date.now() + 60_000),
  });
  const token = signAccessToken({ sub: user.id, role, emailVerified: true, jti }, 60);
  return { id: user.id, headers: { ...origin, Authorization: `Bearer ${token}` } };
}

describe("support tickets", () => {
  it("keeps guest messages private even when the email belongs to a member", async () => {
    const member = await account("user", contact.email);
    const staff = await account("support");
    const created = await request(app).post(`${base}/contact`).set(origin).send(contact).expect(201);
    const receipt = created.body.data;
    expect(receipt).toEqual({ reference: expect.stringMatching(/^MD-[A-F0-9]{12}$/), accessKey: expect.any(String) });
    expect(created.headers["cache-control"]).toContain("no-store");
    const stored = await SupportTicket.findOne().select("+guestKeyHash");
    expect(stored?.guestKeyHash).toBe(hashToken(receipt.accessKey));
    const list = await request(app).get(`${base}/tickets`).set(member.headers).expect(200);
    expect(list.body.data.items).toEqual([]);
    await request(app).get(`${base}/tickets/${receipt.reference}`).set(member.headers).expect(404);
    await request(app).post(`${base}/contact/thread`).set(origin).send({ reference: receipt.reference }).expect(400);
    await request(app).post(`${base}/contact/thread`).set(origin)
      .send({ ...receipt, accessKey: "a".repeat(32) }).expect(404);
    const answer = await request(app).post(`${base}/admin/tickets/${receipt.reference}/replies`)
      .set(staff.headers).send({ message: "Check the results page." }).expect(200);
    expect(answer.body.data.ticket.requester.email).toBe(contact.email);
    expect(answer.text).not.toContain(receipt.accessKey);
    const thread = await request(app).post(`${base}/contact/thread`).set(origin).send(receipt).expect(200);
    expect(thread.body.data.ticket.messages[1].author).toBe("staff");
    expect(thread.text).not.toContain(contact.email);
    await request(app).post(`${base}/contact/replies`).set(origin)
      .send({ ...receipt, message: "Thank you!" }).expect(200);
    expect(await Notification.countDocuments()).toBe(0);
    const logs = JSON.stringify(await AuditLog.find());
    for (const value of [receipt.accessKey, contact.email, question.message]) expect(logs).not.toContain(value);
  });

  it("scopes member queries, paginates and filters without returning messages or contact details", async () => {
    const owner = await account();
    const other = await account();
    const admin = await account("admin");
    const first = await request(app).post(`${base}/tickets`).set(owner.headers).send(question).expect(201);
    const { reference } = first.body.data.ticket;
    await request(app).post(`${base}/tickets`).set(owner.headers).send(question).expect(201);
    const list = await request(app).get(`${base}/tickets?page=2&pageSize=1&status=open`).set(owner.headers).expect(200);
    expect(list.body.data.pagination).toEqual({ page: 2, pageSize: 1, total: 2, totalPages: 2 });
    expect(list.body.data.items).toHaveLength(1);
    expect(list.text).not.toContain(question.message);
    const queue = await request(app).get(`${base}/admin/tickets?reference=${reference}`).set(admin.headers).expect(200);
    expect(queue.body.data.items).toHaveLength(1);
    expect(queue.text).not.toContain("email");
    await request(app).get(`${base}/tickets/${reference}`).set(other.headers).expect(404);
    await request(app).post(`${base}/tickets/${reference}/replies`).set(other.headers).send({ message: "Hi" }).expect(404);
    const view = await request(app).get(`${base}/admin/tickets/${reference}`).set(admin.headers).expect(200);
    expect(view.body.data.ticket.requester.name).toBe("Ticket tester");
  });

  it("notifies only the ticket owner on staff updates and audits transitions without message text", async () => {
    const member = await account();
    const support = await account("support");
    const admin = await account("super_admin");
    const created = await request(app).post(`${base}/tickets`).set(member.headers).send(question).expect(201);
    const { reference } = created.body.data.ticket;
    const path = `${base}/admin/tickets/${reference}`;
    const reply = await request(app).post(`${path}/replies`).set(support.headers)
      .send({ message: "See your dashboard." }).expect(200);
    expect(reply.body.data.ticket.status).toBe("answered");
    const followUp = await request(app).post(`${base}/tickets/${reference}/replies`)
      .set(member.headers).send({ message: "Can you clarify?" }).expect(200);
    expect(followUp.body.data.ticket.status).toBe("open");
    expect(followUp.body.data.ticket.requester).toBeUndefined();
    await request(app).patch(`${path}/status`).set(admin.headers).send({ status: "closed" }).expect(200);
    await request(app).post(`${base}/tickets/${reference}/replies`).set(member.headers)
      .send({ message: "A follow-up" }).expect(409);
    const notes = await Notification.find();
    expect(notes).toHaveLength(2);
    for (const note of notes) {
      expect(note.userId.toString()).toBe(member.id);
      expect(note.href).toBe(`/dashboard/support?ticket=${reference}`);
      expect(note.body).not.toContain("See your dashboard.");
    }
    expect(await AuditLog.countDocuments({ actorId: admin.id, action: "support.status_changed" })).toBe(1);
    expect(await AuditLog.countDocuments({ actorId: support.id, action: "support.replied" })).toBe(1);
  });

  it("requires a live staff account with an authorized role", async () => {
    await request(app).get(`${base}/tickets`).expect(401);
    await request(app).get(`${base}/admin/tickets`).expect(401);
    for (const role of ["user", "moderator"] as const) {
      const actor = await account(role);
      const path = `${base}/admin/tickets`;
      await request(app).get(path).set(actor.headers).expect(403);
      await request(app).post(`${path}/MD-0123456789AB/replies`).set(actor.headers).send({ message: "x" }).expect(403);
      await request(app).patch(`${path}/MD-0123456789AB/status`).set(actor.headers).send({ status: "closed" }).expect(403);
    }
  });

  it("rejects invalid or injected fields, untrusted origins and malformed pagination", async () => {
    const member = await account();
    await request(app).post(`${base}/contact`).send(contact).expect(403);
    await request(app).post(`${base}/contact`).set("Origin", allowedOrigins[0]).send(contact).expect(403);
    await request(app).post(`${base}/contact`).set(origin).send({ ...contact, email: "invalid" }).expect(400);
    for (const override of [{ status: "closed" }, { userId: member.id }, { subject: " \n " },
      { topic: "unlisted" }, { message: "x".repeat(4001) }]) {
      await request(app).post(`${base}/tickets`).set(member.headers).send({ ...question, ...override }).expect(400);
    }
    for (const query of ["page=0", "pageSize=51", "status=bogus", "userId=test", "page=1&page=2"]) {
      await request(app).get(`${base}/tickets?${query}`).set(member.headers).expect(400);
    }
    expect(await SupportTicket.countDocuments()).toBe(0);
  });

  it("limits guest submissions per IP", async () => {
    const headers = { ...origin, "X-Forwarded-For": "192.0.2.10" };
    for (let i = 0; i < 5; i++) {
      await request(app).post(`${base}/contact`).set(headers).send({}).expect(400);
    }
    await request(app).post(`${base}/contact`).set(headers).send(contact).expect(429);
  });
});
