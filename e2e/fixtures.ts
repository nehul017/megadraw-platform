import { expect, test as base, type Page } from "@playwright/test";
import { randomBytes } from "node:crypto";
import { once } from "node:events";
import { createServer } from "node:http";
import { MongoMemoryReplSet } from "../backend/node_modules/mongodb-memory-server";
import { apiPort, baseURL } from "./ports";

type App = {
  password: string;
  verificationToken: (email: string) => Promise<string>;
  makeDrawDue: (tableName: string) => Promise<string>;
  maintenance: (value: boolean) => Promise<void>;
  resetTestBudget: () => Promise<void>;
};

export const test = base.extend<{ requestBudget: void }, { app: App }>({
  requestBudget: [
    async ({ app }, use) => {
      await app.resetTestBudget();
      await use();
    },
    { auto: true },
  ],
  app: [
    async ({}, use) => {
      const mongo = await MongoMemoryReplSet.create({
        replSet: { count: 1 },
        instanceOpts: [{ launchTimeout: 90_000 }],
      });
      const server = createServer();
      try {
        // Set these before the first backend import. Never use the developer's
        // database, dotenv credentials, default listener or session secret.
        Object.assign(process.env, {
          NODE_ENV: "test",
          PORT: String(apiPort),
          CLIENT_URL: baseURL,
          MONGODB_URI: mongo.getUri("aether_e2e"),
          JWT_SECRET: randomBytes(32).toString("hex"),
          COOKIE_NAME: "aether_session",
          REFRESH_COOKIE_NAME: "aether_refresh",
          CSRF_COOKIE_NAME: "aether_csrf",
          EMAIL_FROM: "",
          EMAIL_API_KEY: "",
          RESEND_API_KEY: "",
        });
        const {
          app,
          connectDatabase,
          disconnectDatabase,
          createSocketServer,
          hashPassword,
          createRawToken,
          hashToken,
          User,
          EmailVerificationToken,
          Table,
          Draw,
          PlatformSettings,
          generalRateLimit,
        } = require("./backend") as typeof import("./backend");

        server.on("request", app);
        const io = createSocketServer(server);
        try {
          await connectDatabase();
          const password = `Pw9-${randomBytes(16).toString("hex")}`;
          const passwordHash = await hashPassword(password);
          const accounts = [
            {
              username: "admin",
              fullName: "Test Admin",
              email: "admin@aether.local",
              role: "super_admin",
            },
            {
              username: "participant",
              fullName: "Morgan Lee",
              email: "player@example.test",
              role: "user",
            },
            {
              username: "member",
              fullName: "Casey Green",
              email: "member@example.test",
              role: "user",
            },
          ] as const;
          await User.create(
            accounts.map((account) => ({
              ...account,
              passwordHash,
              mobileNumber: "+12025550123",
              emailVerified: true,
              ageConfirmed: true,
              confirmedMinAge: 18,
              jurisdiction: "US",
              termsAcceptedAt: new Date(),
            })),
          );
          await Table.create([
            {
              name: "Discovery Circle",
              slug: "discovery-circle",
              summary: "A five-seat table with a single placement.",
              featured: true,
              maxParticipants: 5,
              winnerCount: 1,
              drawScheduledAt: new Date(Date.now() + 86_400_000),
            },
            {
              name: "Meridian Room",
              slug: "meridian-room",
              bannerAccent: "violet",
              summary: "A compact demo table with ten placements.",
              featured: true,
              maxParticipants: 50,
              winnerCount: 10,
              drawScheduledAt: new Date(Date.now() + 2 * 86_400_000),
            },
            {
              name: "North Table",
              slug: "north-table",
              bannerAccent: "gold",
              summary: "Registration opens tomorrow.",
              featured: true,
              status: "upcoming",
              registrationOpen: false,
              registrationOpensAt: new Date(Date.now() + 86_400_000),
              maxParticipants: 24,
              winnerCount: 5,
              drawScheduledAt: new Date(Date.now() + 3 * 86_400_000),
            },
            {
              name: "Velvet Room",
              slug: "velvet-room",
              summary: "A VIP demo-credit table with bidding and three paid places.",
              shape: "vip",
              theme: "royal",
              maxParticipants: 12,
              winnerCount: 3,
              drawScheduledAt: new Date(Date.now() + 4 * 86_400_000),
              // Integer minor units: 10.00 fee, bids 5.00–50.00 in 5.00 steps.
              economy: {
                joiningFee: "1000",
                bidding: { enabled: true, minBid: "500", maxBid: "5000", defaultBid: "500", increment: "500", maxBidsPerUser: 3 },
                payout: { deductionBps: 1000, tiers: [{ fromRank: 1, toRank: 1, bps: 6000 }, { fromRank: 2, toRank: 3, bps: 4000 }] },
              },
            },
          ]);
          server.listen(apiPort, "127.0.0.1");
          await once(server, "listening");
          await use({
            password,
            async resetTestBudget() {
              // All isolated browsers and SSR requests originate from one IP.
              // Keep the normal budget per scenario, including all auth limits.
              await generalRateLimit.resetKey("127.0.0.1");
            },
            async maintenance(value) {
              await PlatformSettings.updateOne(
                { key: "singleton" },
                { $set: { maintenanceMode: value } },
                { upsert: true },
              );
            },
            async verificationToken(email) {
              // No email transport in tests. Replace only the hash, keeping the
              // registration expiry and exercising the real verification endpoint.
              const token = createRawToken();
              const user = await User.findOne({ email, emailVerified: false }).orFail();
              const result = await EmailVerificationToken.updateOne(
                { userId: user._id },
                { $set: { tokenHash: hashToken(token) } },
              );
              expect(result.modifiedCount).toBe(1);
              return token;
            },
            async makeDrawDue(tableName) {
              // Advance only the schedule after registration closes. The API
              // still locks, executes, verifies and publishes the real draw.
              const now = new Date();
              const table = await Table.findOneAndUpdate(
                { name: tableName, status: "closed", registrationOpen: false },
                { $set: { drawScheduledAt: now } },
              ).orFail();
              const draw = await Draw.findOneAndUpdate(
                { tableId: table._id, status: "scheduled" },
                { $set: { scheduledAt: now } },
              ).orFail();
              return draw.id;
            },
          });
        } finally {
          await io.close();
          await disconnectDatabase();
        }
      } finally {
        await mongo.stop();
      }
    },
    { scope: "worker", auto: true, timeout: 180_000 },
  ],
});

export async function login(
  page: Page,
  email: string,
  password: string,
  destination = "/dashboard",
) {
  await page.goto("/login");
  await page.getByRole("textbox", { name: /email/i }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: /^(login|sign in)$/i }).click();
  await expect(page).toHaveURL(destination);
}

export { expect };
