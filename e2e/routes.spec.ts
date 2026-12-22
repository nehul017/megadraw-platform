import type { Page } from "@playwright/test";
import { expect, login, test } from "./fixtures";

// Requests share each browser context's real cookies, but never run client JS.
// Catch errors inside streamed Next responses that still carry an HTTP 200.
async function checkRoutes(page: Page, routes: string[]) {
  for (const path of routes) {
    await test.step(`SSR ${path}`, async () => {
      const response = await page.request.get(path, { maxRedirects: 0, timeout: 90_000 });
      expect(response.status(), path).toBe(200);
      const html = await response.text();
      expect(html, path).toContain("<main");
      expect(html, path).not.toMatch(
        /data-dgst="(?:NEXT_REDIRECT|[0-9]+)|Live services are unavailable\./,
      );
      await response.dispose();
    });
  }
}

test("public pages render on the server", async ({ page }) => {
  test.setTimeout(420_000);
  await checkRoutes(page, [
    "/",
    "/tables",
    "/tables/discovery-circle",
    "/draws",
    "/winners",
    "/how-it-works",
    "/faq",
    "/contact",
    "/terms",
    "/about",
    "/privacy",
    "/responsible-participation",
    "/risk-disclosure",
    "/login",
    "/signup",
    "/forgot-password",
    "/verify-email",
    "/reset-password",
    "/account-locked",
    "/session-expired",
    "/403",
    "/unauthorized",
  ]);
});

test("member workspace pages render with a server session", async ({ page, app }) => {
  test.setTimeout(300_000);
  await login(page, "player@example.test", app.password);
  await checkRoutes(page, ["/lobby"]);
  await checkRoutes(
    page,
    [
      "",
      "/tables",
      "/my-tables",
      "/results",
      "/activity",
      "/notifications",
      "/profile",
      "/security",
      "/settings",
      "/support",
    ].map((path) => `/dashboard${path}`),
  );
});

test("staff workspace pages render with a server session", async ({ page, app }) => {
  test.setTimeout(360_000);
  await login(page, "admin@aether.local", app.password, "/admin");
  await checkRoutes(
    page,
    [
      "",
      "/tables",
      "/tables/create",
      "/users",
      "/draws",
      "/results",
      "/content",
      "/notifications",
      "/support",
      "/settings",
      "/audit-logs",
      "/security",
    ].map((path) => `/admin${path}`),
  );
});
