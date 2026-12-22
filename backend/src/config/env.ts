import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(5000),
  CLIENT_URL: z.string().trim().min(1).default("http://localhost:3000"),
  MONGODB_URI: z
    .string()
    .trim()
    .min(1)
    .refine(
      (value) => value.startsWith("mongodb://") || value.startsWith("mongodb+srv://"),
      "MONGODB_URI must use the mongodb:// or mongodb+srv:// scheme",
    ),
  JWT_SECRET: z.string().trim().min(16),
  COOKIE_NAME: z.string().trim().min(1).default("aether_session"),
  REFRESH_COOKIE_NAME: z.string().trim().min(1).default("aether_refresh"),
  CSRF_COOKIE_NAME: z.string().trim().min(1).default("aether_csrf"),
  ACCESS_TOKEN_MINUTES: z.coerce.number().int().min(1).max(60).default(15),
  SESSION_DAYS: z.coerce.number().int().positive().default(1),
  SESSION_REMEMBER_DAYS: z.coerce.number().int().positive().default(30),
  // Demo credits have no monetary value. Off unless explicitly enabled in production.
  DEMO_CREDITS_ENABLED: z.enum(["true", "false"]).optional(),
  DEMO_CREDIT_GRANT: z.coerce.number().int().min(1).max(100_000).default(1000),
}).refine(
  (config) => config.NODE_ENV !== "production" || Buffer.byteLength(config.JWT_SECRET) >= 32,
  { path: ["JWT_SECRET"], message: "Production requires a 32-byte or longer secret" },
).refine(
  (config) => new Set([config.COOKIE_NAME, config.REFRESH_COOKIE_NAME, config.CSRF_COOKIE_NAME]).size === 3,
  { path: ["COOKIE_NAME"], message: "Cookie names must be distinct" },
);

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const fields = parsed.error.issues
    .map((issue) => issue.path.join("."))
    .filter((field) => field.length > 0);

  console.error(
    `Invalid environment configuration: ${fields.join(", ") || "unknown variable"}`,
  );
  process.exit(1);
}

export const env = parsed.data;

export const isProduction = env.NODE_ENV === "production";

export const demoCreditsEnabled = env.DEMO_CREDITS_ENABLED
  ? env.DEMO_CREDITS_ENABLED === "true" : !isProduction;

// The simulated crypto provider fabricates transfers and must never run in production.
export const simulatedCryptoEnabled = !isProduction;

export const allowedOrigins = env.CLIENT_URL.split(",")
  .map((origin) => origin.trim().replace(/\/$/, ""))
  .filter((origin) => origin.length > 0);
