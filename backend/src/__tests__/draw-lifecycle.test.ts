import { createHash, createHmac, randomBytes, randomUUID } from "node:crypto";
import { Types } from "mongoose";
import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { allowedOrigins, env } from "../config/env";
import { app } from "../server";
import { Session } from "../models/session.model";
import { signAccessToken } from "../services/token.service";
import { AuditLog } from "../models/audit-log.model";
import { Draw } from "../models/draw.model";
import { DrawResult } from "../models/draw-result.model";
import { Notification } from "../models/notification.model";
import { Participant } from "../models/participant.model";
import { Table } from "../models/table.model";
import { User } from "../models/user.model";
import {
  cancelDraw, executeDraw, publishDraw, scheduleDraw, verifyAdminDraw, verifyDraw,
} from "../services/draw-engine.service";
import { sampleIndex } from "../services/draw-proof";
import { getAdminDrawDetail, getDrawDetail, listDrawHistory } from "../services/draws.service";
import { runDueDraws } from "../services/draw-worker.service";

const admin = new Types.ObjectId().toString();
const hash = (input: string) => createHash("sha256").update(input).digest("hex");

async function fixture() {
  const scheduledAt = new Date(Date.now() + 60_000);
  const table = await Table.create({
    name: "Demo draw", slug: "demo-draw", summary: "Draw verification fixture",
    maxParticipants: 20, currentParticipants: 8, winnerCount: 2, drawScheduledAt: scheduledAt,
  });
  const draw = await scheduleDraw({ tableId: table.id, scheduledAt, actorId: admin });
  const users = await User.insertMany(Array.from({ length: 8 }, (_, i) => ({
    fullName: `Private Name ${i}`, email: `private${i}@example.org`, mobileNumber: "55512345",
    passwordHash: "test", termsAcceptedAt: new Date(), emailVerified: i !== 4, ageConfirmed: i !== 5,
    isActive: i !== 6, notificationPreferences: { email: false, inApp: true },
  })));
  const entries = await Participant.insertMany(users.map((u, i) => ({
    tableId: table._id, userId: u._id, status: i === 7 ? "withdrawn" : "active",
    joinedAt: new Date(Date.now() - 120_000),
  })));
  async function due(closed = true) {
    const time = new Date(Date.now() - 1000);
    await Draw.updateOne({ _id: draw._id }, { $set: { scheduledAt: time } });
    await Table.updateOne({ _id: table._id }, {
      $set: { drawScheduledAt: time, status: closed ? "closed" : "open", registrationOpen: !closed },
    });
  }
  const id = String(draw._id);
  return { draw, id, table, due, users, entries, execute: () => executeDraw({ drawId: id, actorId: admin }) };
}

describe("draw lifecycle", () => {
  it("preserves legacy unnumbered placements but never duplicates a numbered entry", async () => {
    const drawId = new Types.ObjectId();
    const tableId = new Types.ObjectId();
    // Raw inserts reproduce legacy documents without satisfying the new schema.
    const records = DrawResult.db.db!.collection(DrawResult.collection.name);
    const row = { drawId, tableId, publishedAt: new Date(), displayName: "Legacy" };
    await records.insertMany([{ ...row, placement: 1 }, { ...row, placement: 2 }]);
    await expect(DrawResult.create({ ...row, placement: 3 })).rejects.toThrow(/participantIndex/);
    await DrawResult.create({ ...row, participantIndex: 0, placement: 3 });
    await expect(DrawResult.create({ ...row, participantIndex: 0, placement: 4 }))
      .rejects.toMatchObject({ code: 11000 });
    expect(await records.countDocuments({ drawId })).toBe(3);
  });

  it("rejects the incomplete uint32 tail but accepts every word for a power of two", () => {
    const words = [0xffffffff, 7];
    expect(sampleIndex(3, () => words.shift()!)).toBe(1);
    expect(words).toEqual([]);
    expect(sampleIndex(8, () => 0xffffffff)).toBe(7);
  });

  it("locks only due, closed draws and keeps pending results out of every read", async () => {
    const { draw, id, table, due, execute } = await fixture();
    expect(draw.seedSealed).toBeUndefined();
    expect((await scheduleDraw({ tableId: table.id, scheduledAt: draw.scheduledAt })).id).toBe(id);
    await expect(execute()).rejects.toThrow("scheduled");
    await due(false);
    await expect(execute()).rejects.toThrow("closed");
    await runDueDraws();
    const detail = await getDrawDetail(id);
    expect(detail.draw).toMatchObject({ status: "processing", seedReveal: null, participantsSnapshotCount: 4 });
    expect(detail.results).toEqual([]);
    expect(await listDrawHistory()).toEqual([]);
    expect(await DrawResult.countDocuments()).toBe(0);
    expect(await Notification.countDocuments({ category: "draw" })).toBe(4);
    await expect(verifyDraw(id)).rejects.toThrow("published");
    await expect(publishDraw(id, admin)).rejects.toThrow("verified");
    const preview = await verifyAdminDraw(id);
    expect(preview).toMatchObject({ verified: true, seedReveal: "", storedWinners: [], computedWinners: [] });
    await expect(publishDraw(id, admin)).rejects.toThrow("verified");
    expect((await getAdminDrawDetail(id, true)).snapshot).toHaveLength(4);
    expect(await getAdminDrawDetail(id, true)).toMatchObject({
      configuration: {tableName: "Demo draw", capacity: 20, winnerCount: 2},
    });
    expect((await getAdminDrawDetail(id, false)).snapshot).toEqual([]);
  });

  it("freezes eligibility once, handles racing retries and permits independent public replay", async () => {
    const { id, due, execute, users, entries } = await fixture();
    await due();
    const attempts = await Promise.allSettled([execute(), execute(), execute()]);
    expect(attempts.some(a => a.status === "fulfilled")).toBe(true);
    await execute();
    expect(await AuditLog.countDocuments({ action: "draw.execute" })).toBe(1);
    await Participant.updateMany({}, { $set: { status: "withdrawn" } });
    await verifyAdminDraw(id, admin);
    await publishDraw(id, admin);
    await publishDraw(id, admin);
    expect(await AuditLog.countDocuments({ action: "draw.publish" })).toBe(1);
    expect(await Notification.countDocuments({ category: "draw" })).toBe(8);
    const proof = await verifyDraw(id);
    const detail = await getDrawDetail(id);
    expect(detail.results).toHaveLength(2);
    expect(proof.verified).toBe(true);
    expect(hash(proof.seedReveal)).toBe(proof.seedCommitment);
    expect(hash(proof.snapshot.join(":"))).toBe(proof.participantsSnapshotHash);
    const pool = [...proof.snapshot];
    let counter = 0;
    for (const result of detail.results) {
      let word;
      do {
        const suffix = Buffer.alloc(4);
        suffix.writeUInt32BE(counter++);
        word = createHmac("sha256", Buffer.from(proof.seedReveal, "hex"))
          .update(proof.participantsSnapshotHash).update(suffix).digest().readUInt32BE();
      } while (word >= Math.floor(2 ** 32 / pool.length) * pool.length);
      const index = word % pool.length;
      expect(result.token).toBe(pool[index]);
      pool[index] = pool[pool.length - 1];
      pool.pop();
    }
    const json = JSON.stringify({ proof, detail });
    for (const record of [...users, ...entries]) expect(json).not.toContain(String(record._id));
    expect(json).not.toMatch(/Private Name|example.org|seedSealed|entryKey/);
    await expect(cancelDraw(id, "Too late", admin)).rejects.toThrow();
    await expect(DrawResult.updateOne({ drawId: id }, { $set: { placement: 20 } })).rejects.toThrow("immutable");
    expect((await Draw.updateOne({ _id: id }, { $set: { status: "scheduled" } })).matchedCount).toBe(0);
    await DrawResult.collection.updateOne({ drawId: new Types.ObjectId(id) }, { $set: { token: "corrupt" } });
    expect((await verifyDraw(id)).verified).toBe(false);
  });

  it("rolls back an insufficient pool and records an immutable cancellation reason", async () => {
    const { id, due, execute, table } = await fixture();
    await due();
    await User.updateMany({}, { $set: { isActive: false } });
    await expect(execute()).rejects.toThrow("eligible");
    expect((await Table.findById(table.id))?.status).toBe("closed");
    await expect(cancelDraw(id, "   ", admin)).rejects.toThrow("reason");
    await cancelDraw(id, "Insufficient entries", admin);
    await cancelDraw(id, "Insufficient entries", admin);
    await expect(cancelDraw(id, "Rewrite", admin)).rejects.toThrow();
    await expect(execute()).rejects.toThrow();
    expect((await AuditLog.findOne({ action: "draw.cancel" }))?.metadata.reason).toBe("Insufficient entries");
    expect((await getAdminDrawDetail(id, true)).cancellationReason).toBe("Insufficient entries");
  });

  it("rejects tampering even after approval", async () => {
    const { id, due, execute, draw } = await fixture();
    await due();
    await execute();
    await verifyAdminDraw(id, admin);
    await Draw.collection.updateOne({ _id: draw._id }, { $set: { "frozen.entries.0.token": "bad" } });
    await expect(publishDraw(id, admin)).rejects.toThrow("Verification failed");
    expect((await getDrawDetail(id)).draw.seedReveal).toBeNull();
    expect(await DrawResult.countDocuments()).toBe(0);
  });

  it("requires an authenticated verification POST and returns no private fields over HTTP", async () => {
    const { id, due } = await fixture();
    await due();
    const staff = await User.create({
      fullName: "Test Admin", email: "staff@example.org", mobileNumber: "55512345",
      passwordHash: "unused", termsAcceptedAt: new Date(), emailVerified: true, role: "admin",
    });
    const jti = randomUUID();
    await Session.create({ userId: staff._id, jti, refreshTokenHash: randomUUID(), expiresAt: new Date(Date.now() + 600_000) });
    const token = signAccessToken({ sub: staff.id, role: "admin", jti, emailVerified: true }, 600);
    const csrf = randomBytes(24).toString("hex");
    const headers = { Origin: allowedOrigins[0], "x-csrf-token": csrf,
      Cookie: `${env.COOKIE_NAME}=${token}; ${env.CSRF_COOKIE_NAME}=${csrf}` };
    const path = `/api/v1/admin/draws/${id}`;
    const post = (action: string) => request(app).post(`${path}/${action}`).set(headers);
    const publicPath = `/api/v1/draws/${id}`;
    await request(app).get(path).expect(401);
    const execution = await post("execute").expect(200);
    expect(execution.body.data.draw.status).toBe("processing");
    expect(execution.text).not.toMatch(/frozen|entryKey|seedSealed|lockId|userId/);
    await request(app).get(`${publicPath}/verify`).expect(409);
    const preview = await request(app).get(`${path}/verify`).set(headers).expect(200);
    expect(preview.body.data.report.seedReveal).toBe("");
    await post("publish").expect(409);
    const approval = await post("verify").expect(200);
    expect(approval.body.data.report.verified).toBe(true);
    const published = await post("publish").expect(200);
    expect(published.body.data.draw.status).toBe("published");
    const report = await request(app).get(`${publicPath}/verify`).expect(200);
    expect(report.body.data.report.snapshot).toHaveLength(4);
    expect(report.text).not.toMatch(/entryKey|seedSealed|userId|participantId|example.org/);
    expect((await request(app).get(publicPath).expect(200)).body.data.results).toHaveLength(2);
  });

  it("keeps a failed publication invisible and safely resumes on retry", async () => {
    const { id, due, execute } = await fixture();
    await due();
    await execute();
    await verifyAdminDraw(id, admin);
    const fail = vi.spyOn(AuditLog, "create").mockRejectedValueOnce(new Error("interrupted"));
    try {
      await expect(publishDraw(id, admin)).rejects.toThrow("interrupted");
    } finally {
      fail.mockRestore();
    }
    expect(await DrawResult.find()).toEqual([]);
    expect(await DrawResult.countDocuments()).toBe(0);
    expect((await getDrawDetail(id)).results).toEqual([]);
    await publishDraw(id, admin);
    expect((await verifyDraw(id)).verified).toBe(true);
    expect(await DrawResult.countDocuments()).toBe(2);
  });
});
