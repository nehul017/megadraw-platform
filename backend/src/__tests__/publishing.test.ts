import { randomBytes, randomUUID } from "node:crypto";
import request from "supertest";
import { expect, it } from "vitest";
import { allowedOrigins, env } from "../config/env";
import { User } from "../models/user.model";
import { Session } from "../models/session.model";
import { AuditLog } from "../models/audit-log.model";
import { PlatformSettings } from "../models/platform-settings.model";
import { Table } from "../models/table.model";
import { signAccessToken } from "../services/token.service";
import { demoProvider } from "../services/providers";
import { runDueDraws } from "../services/draw-worker.service";
import { seedSampleCatalog } from "../services/seed.service";
import { app } from "../server";

const root = "/api/v1/content";

it("keeps drafts and templates private, publishes and retracts content with an audit trail", async () => {
  const editor = await User.create({
    fullName: "Test Editor",
    email: "editor@example.test",
    passwordHash: "unused",
    mobileNumber: "0000000000",
    termsAcceptedAt: new Date(),
    role: "admin",
    emailVerified: true,
  });
  const jti = randomUUID();
  await Session.create({
    userId: editor._id,
    jti,
    refreshTokenHash: randomUUID(),
    expiresAt: new Date(Date.now() + 600000),
  });
  const token = signAccessToken(
    { sub: editor.id, role: "admin", jti, emailVerified: true },
    600,
  );
  const csrf = randomBytes(24).toString("hex");
  const save = (kind: string, published: boolean) =>
    request(app)
      .put(`${root}/manage`)
      .set({
        Origin: allowedOrigins[0],
        Cookie: `${env.COOKIE_NAME}=${token}; ${env.CSRF_COOKIE_NAME}=${csrf}`,
        "x-csrf-token": csrf,
      })
      .send({
        kind,
        key: "system",
        title: "Table update",
        body: "New tables available.",
        published,
      });
  await request(app).get(`${root}/manage`).expect(401);
  await save("bad-kind", true).expect(400);
  await save("template", true).expect(200);
  await save("announcement", false).expect(200);
  const entries = async () =>
    (await request(app).get(root).expect(200)).body.data.entries;
  expect(await entries()).toEqual([]);
  await save("announcement", true).expect(200);
  const feed = await entries();
  expect(feed).toHaveLength(1);
  expect(feed[0]).not.toHaveProperty("editor");
  await save("announcement", false).expect(200);
  expect(await entries()).toEqual([]);
  expect(await AuditLog.countDocuments({ action: "content.save" })).toBe(4);
  await expect(AuditLog.deleteMany({}).exec()).rejects.toThrow("append-only");
});

it("keeps maintenance visible and prevents participation during maintenance", async () => {
  await PlatformSettings.create({ key: "singleton", maintenanceMode: true });
  const { body } = await request(app).get(root).expect(200);
  expect(body.data.maintenanceMode).toBe(true);
  await request(app).get("/api/v1/tables").expect(503);
  await request(app).get("/api/v1/auth/csrf").expect(200);
});

it("does not seed outside development or enable financial providers", async () => {
  await seedSampleCatalog();
  expect(await User.countDocuments()).toBe(0);
  expect(await Table.countDocuments()).toBe(0);
  for (const feature of [
    "paidEntry",
    "deposit",
    "withdrawal",
    "wallet",
    "payout",
    "gateway",
  ] as const) {
    await expect(demoProvider.authorize(feature, "test")).rejects.toMatchObject({
      statusCode: 403,
    });
  }
});

it("synchronizes scheduled registration without requiring a website visit", async () => {
  const now = Date.now();
  const table = await Table.create({
    slug: "clock",
    name: "Clock",
    summary: "Scheduled",
    maxParticipants: 10,
    winnerCount: 2,
    status: "upcoming",
    registrationOpen: false,
    registrationOpensAt: new Date(now + 60000),
    registrationClosesAt: new Date(now + 120000),
    drawScheduledAt: new Date(now + 180000),
  });
  await runDueDraws(new Date(now + 61000));
  expect(await Table.findById(table._id)).toMatchObject({
    status: "open",
    registrationOpen: true,
  });
  await runDueDraws(new Date(now + 121000));
  expect(await Table.findById(table._id)).toMatchObject({
    status: "closed",
    registrationOpen: false,
  });
});
