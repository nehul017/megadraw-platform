import { defineConfig } from "@playwright/test";
import { apiURL, baseURL, webPort } from "./e2e/ports";

const next = "node frontend/node_modules/next/dist/bin/next";
const site = "e2e/.app/site";
const prepare =
  process.env.E2E_REUSE_BUILD === "1"
    ? ""
    : `node e2e/stage.mjs && ${next} build ${site} && `;

export default defineConfig({
  testDir: "./e2e",
  testIgnore: "**/.app/**",
  workers: 1,
  timeout: 180_000,
  expect: { timeout: 30_000 },
  use: {
    baseURL,
    browserName: "chromium",
    channel: process.env.E2E_CHANNEL,
    actionTimeout: 20_000,
    navigationTimeout: 90_000,
    timezoneId: "UTC",
  },
  webServer: {
    command: `${prepare}${next} start ${site} --hostname 127.0.0.1 --port ${webPort}`,
    stdout: "pipe",
    env: {
      NEXT_DIST_DIR: ".next-e2e",
      NEXT_TELEMETRY_DISABLED: "1",
      RAYON_NUM_THREADS: "2",
      NEXT_PUBLIC_SITE_URL: baseURL,
      NEXT_PUBLIC_API_URL: `${apiURL}/api/v1`,
      NEXT_PUBLIC_COOKIE_NAME: "aether_session",
      NEXT_PUBLIC_REFRESH_COOKIE_NAME: "aether_refresh",
      NEXT_PUBLIC_CSRF_COOKIE_NAME: "aether_csrf",
      API_PROXY_TARGET: apiURL,
    },
    port: webPort,
    reuseExistingServer: false,
    gracefulShutdown: { signal: "SIGTERM", timeout: 10_000 },
    timeout: 480_000,
  },
});
