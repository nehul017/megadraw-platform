import mongoose from "mongoose";
import { randomBytes } from "node:crypto";
import { afterAll, afterEach, beforeAll, inject } from "vitest";
import { generalRateLimit } from "../middleware/rate-limit";

declare module "vitest" {
  export interface ProvidedContext { testMongo: string }
}

process.env.NODE_ENV = "test";
// Imports (including env parsing) run before beforeAll. Never depend on a
// developer .env or permit a test to fall back to the configured database.
const uri = inject("testMongo");
if (!uri || !uri.includes("/megadraw_test")) throw new Error("Isolated test database required");
process.env.MONGODB_URI = uri;
process.env.AUTO_EXECUTE_DRAWS = "false";
process.env.JWT_SECRET = randomBytes(32).toString("hex");
process.env.COOKIE_NAME = "aether_session";
process.env.REFRESH_COOKIE_NAME = "aether_refresh";
process.env.CSRF_COOKIE_NAME = "aether_csrf";
process.env.CLIENT_URL = "http://localhost:3000";
process.env.EMAIL_API_KEY = "";
process.env.RESEND_API_KEY = "";
process.env.EMAIL_FROM = "";

beforeAll(async () => {
  const { env } = await import("../config/env.js");
  if (env.NODE_ENV !== "test" || env.MONGODB_URI !== uri) throw new Error("Refusing non-test database");
  const { connectDatabase } = await import("../config/database.js");
  await connectDatabase();
});

afterEach(async () => {
  // The shared Vitest worker sends every suite's requests from loopback.
  // Keep limits active within a test without charging the next test for them.
  generalRateLimit.resetKey("127.0.0.1");
  generalRateLimit.resetKey("::/56");
  if (!mongoose.connection.db) return;
  const collections = await mongoose.connection.db.collections();
  await Promise.all(collections.map((c) => c.deleteMany({})));
});

afterAll(async () => {
  await mongoose.disconnect();
});
