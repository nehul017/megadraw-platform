import { randomBytes, randomUUID } from "node:crypto";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { allowedOrigins, env } from "../config/env";
import { AuditLog } from "../models/audit-log.model";
import { Draw } from "../models/draw.model";
import { DrawResult } from "../models/draw-result.model";
import { Participant } from "../models/participant.model";
import { lockedMoneyFlags, PlatformSettings } from "../models/platform-settings.model";
import { Session } from "../models/session.model";
import { Table } from "../models/table.model";
import { User } from "../models/user.model";
import { app } from "../server";
import { signAccessToken } from "../services/token.service";
import type { UserRole } from "../types/user";

const root = "/api/v1/admin";

// The Vitest setup connects Mongoose only to a disposable MongoMemoryServer.
async function account(role: UserRole, emailVerified = true) {
  const jti = randomUUID();
  const user = await User.create({
    fullName: `Test ${role}`,
    username: jti,
    email: `${jti}@example.org`,
    passwordHash: "test-only",
    mobileNumber: "+15550102030",
    termsAcceptedAt: new Date(),
    role,
    emailVerified,
  });
  const id = user._id.toString();
  await Session.create({
    userId: id,
    jti,
    refreshTokenHash: randomUUID(),
    expiresAt: new Date(Date.now() + 600_000),
  });
  const token = signAccessToken({ sub: id, jti, role, emailVerified }, 600);
  const csrf = randomBytes(24).toString("hex");
  const headers = {
    Cookie: `${env.COOKIE_NAME}=${token}; ${env.CSRF_COOKIE_NAME}=${csrf}`,
    Origin: allowedOrigins[0],
    "x-csrf-token": csrf,
  };
  return {
    id,
    get: (path: string) =>
      request(app)
        .get(root + path)
        .set(headers),
    patch: (path: string, body: object) =>
      request(app)
        .patch(root + path)
        .set(headers)
        .send(body),
  };
}

describe("staff permissions", () => {
  it("requires authentication, a staff role and verified staff email by default", async () => {
    await request(app).get(`${root}/dashboard`).expect(401);
    await (await account("user")).get("/dashboard").expect(403);
    await (await account("admin", false)).get("/dashboard").expect(403);
  });

  it("pages participation and published wins independently with stable timestamp ties", async () => {
    const admin = await account("admin");
    const member = await account("user");
    const at = new Date();
    const tables = await Table.insertMany(Array.from({ length: 32 }, (_, index) => ({
      name: `History ${index}`, slug: `history-${index}`, summary: "History fixture",
      maxParticipants: 5, winnerCount: 1, drawScheduledAt: at,
    })));
    await Participant.insertMany(tables.map(table => ({
      userId: member.id, tableId: table.id, joinedAt: at,
    })));
    const draws = await Draw.insertMany(tables.map((table, i) => ({
      tableId: table.id, identifier: `HISTORY-${i}`, scheduledAt: at,
      publishedAt: i ? at : null, status: i ? "published" : "processing", winnerCountSnapshot: 1,
    })));
    await DrawResult.insertMany(draws.map(draw => ({
      drawId: draw.id, userId: member.id, tableId: draw.tableId, placement: 1,
      participantIndex: 0, displayName: "Entry", publishedAt: at,
    })));
    const url = `/users/${member.id}`;
    const first = (await admin.get(url).expect(200)).body.data;
    expect(first.participationPagination).toMatchObject({ page: 1, total: 32, pages: 2 });
    expect(first.winsPagination).toMatchObject({ page: 1, total: 31, pages: 2 });
    const next = (await admin.get(`${url}?participationPage=2`).expect(200)).body.data;
    expect(next.wins).toEqual(first.wins);
    expect(next.participations).toHaveLength(2);
    const last = (await admin.get(`${url}?participationPage=2&winsPage=2`).expect(200)).body.data;
    expect(last.participations).toEqual(next.participations);
    expect(last.wins).toHaveLength(1);
    const entries = [...first.participations, ...last.participations];
    const wins = [...first.wins, ...last.wins];
    expect(new Set(entries.map(entry => entry.id)).size).toBe(32);
    expect(new Set(wins.map(win => win.drawId)).size).toBe(31);
    expect(wins.some(win => win.drawId === draws[0].id)).toBe(false);
    await admin.get(`${url}?winsPage=0`).expect(400);
    await admin.get(`${url}?participationPage=-1`).expect(400);
  });

  it("reports real table, draw, participation and security activity", async () => {
    const admin = await account("admin");
    const member = await account("user");
    const yesterday = new Date(Date.now() - 86_400_000);
    const table = await Table.create({
      name: "Calendar",
      slug: "calendar",
      summary: "Activity testing",
      maxParticipants: 10,
      currentParticipants: 1,
      winnerCount: 1,
      status: "completed",
      registrationOpen: false,
      drawScheduledAt: yesterday,
    });
    await Participant.create({ userId: member.id, tableId: table.id, joinedAt: yesterday });
    await Draw.create({
      identifier: "CALENDAR-1",
      tableId: table.id,
      scheduledAt: yesterday,
      executedAt: yesterday,
      publishedAt: yesterday,
      status: "published",
      winnerCountSnapshot: 1,
    });
    await AuditLog.create({ action: "auth.login_failed", entityType: "user" });
    const { body } = await admin.get("/dashboard").expect(200);
    expect(body.data.counts).toMatchObject({
      usersTotal: 2,
      usersActive: 2,
      tablesTotal: 1,
      tablesCompleted: 1,
      drawsCompleted: 1,
      drawsPublished: 1,
      drawsScheduled: 0,
    });
    expect(body.data.dailyActivity).toContainEqual({
      date: yesterday.toISOString().slice(0, 10),
      registrations: 0,
      joins: 1,
      published: 1,
    });
    const security = await admin.get("/security").expect(200);
    expect(security.body.data).toMatchObject({ activeSessions: 2, failedLogins: 1 });
  });

  it.each(["moderator", "support"] as const)(
    "limits %s to non-sensitive overview data",
    async (role) => {
      const staff = await account(role);
      await AuditLog.create({
        action: "auth.login",
        entityType: "user",
        actorId: staff.id,
      });
      const { body } = await staff.get("/dashboard").expect(200);
      expect(body.data.recentAudits).toEqual([]);
      expect(body.data.recentRegistrations).toEqual([]);
      expect(body.data.dailyActivity).toHaveLength(14);
      expect(body.data.dailyActivity.at(-1).registrations).toBe(1);
      expect(body.data.health.databaseConnected).toBe(true);
      await staff.get("/draws").expect(role === "moderator" ? 200 : 403);
      for (const path of [
        "/users",
        `/users/${staff.id}`,
        "/audit-logs",
        "/settings",
        "/security",
      ]) {
        await staff.get(path).expect(403);
      }
      await staff.patch(`/users/${staff.id}`, { role: "admin" }).expect(403);
    },
  );

  it("keeps admins from promoting accounts, changing peers or writing settings", async () => {
    const admin = await account("admin");
    const member = await account("user");
    const peer = await account("moderator");
    await admin.patch(`/users/${member.id}`, { role: "support" }).expect(403);
    await admin
      .patch(`/users/${peer.id}`, { isActive: false, suspensionReason: "Suspended" })
      .expect(403);
    await admin.patch("/settings", { allowSignups: false }).expect(403);
    await admin.patch(`/users/${member.id}`, { isActive: false }).expect(400);
    await admin
      .patch(`/users/${member.id}`, {
        isActive: false,
        suspensionReason: "Policy review",
      })
      .expect(200);
    await admin.patch(`/users/${member.id}`, { isActive: true }).expect(200);
    expect(await Session.countDocuments({ userId: member.id, revokedAt: null })).toBe(0);
    const { body } = await admin.get(`/users/${member.id}`).expect(200);
    expect(body.data.auditHistory.pagination.total).toBe(2);
    const history = await admin
      .get(`/audit-logs?userId=${member.id}&pageSize=1&page=2`)
      .expect(200);
    expect(history.body.data.items[0].action).toBe("admin.user.suspend");
    expect(
      (await admin.get("/users?search=.&role=user&status=active&verification=verified"))
        .body.data.pagination.total,
    ).toBe(1);
    expect((await admin.get("/users?search=%5B")).body.data.pagination.total).toBe(0);
  });

  it("only allows super admins to assign subordinate roles, with session revocation and history", async () => {
    const owner = await account("super_admin");
    const user = await account("user");
    const other = await account("super_admin");
    await owner.patch(`/users/${owner.id}`, { role: "admin" }).expect(403);
    await owner
      .patch(`/users/${other.id}`, { isActive: false, suspensionReason: "Test" })
      .expect(403);
    await owner.patch(`/users/${user.id}`, { role: "super_admin" }).expect(403);
    await owner.patch(`/users/${user.id}`, { role: "admin", isActive: true }).expect(400);
    await owner.patch(`/users/${user.id}`, { role: "moderator" }).expect(200);
    await user.get("/dashboard").expect(401);
    const log = await AuditLog.findOne({ actorId: owner.id, entityId: user.id });
    expect(log?.metadata).toMatchObject({
      before: { role: "user" },
      after: { role: "moderator" },
    });
  });

  it("persists allowed settings, rejects money flags and applies staff verification policy", async () => {
    const owner = await account("super_admin");
    const unverified = await account("support", false);
    for (const flag of Object.keys(lockedMoneyFlags)) {
      await owner.patch("/settings", { [flag]: true }).expect(400);
    }
    await owner
      .patch("/settings", { jurisdictionsAllowed: ["IN"], jurisdictionsBlocked: ["in"] })
      .expect(400);
    await owner
      .patch("/settings", {
        requireVerifiedStaff: false,
        platformName: "Test",
        logoUrl: "https://example.org/logo.png",
        emailReplyTo: "help@example.org",
        jurisdictionsBlocked: ["us"],
        minAge: 21,
      })
      .expect(200);
    await unverified.get("/dashboard").expect(200);
    await PlatformSettings.updateOne(
      { key: "singleton" },
      { $set: { allowPaidEntry: true } },
    );
    expect((await PlatformSettings.findOne().lean())?.allowPaidEntry).toBe(false);
    expect((await owner.get("/settings")).body.data.settings).toMatchObject({
      ...lockedMoneyFlags,
      platformName: "Test",
      jurisdictionsBlocked: ["US"],
      minAge: 21,
    });
    expect((await owner.get("/security")).body.data.requireVerifiedStaff).toBe(false);
    expect(await AuditLog.countDocuments({ action: "admin.settings.update" })).toBe(1);
  });
});
