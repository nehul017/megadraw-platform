import { expect, login, test } from "./fixtures";
import type { Page } from "@playwright/test";

async function checkLayout(page: Page, path: string) {
  await page.goto(path);
  await expect(page.locator("main h1").first()).toBeVisible();
  await expect(page.getByText("Live services are unavailable.")).not.toBeVisible();
  for (const width of [360, 768, 1024, 1440]) {
    await test.step(`${path} at ${width}px`, async () => {
      await page.setViewportSize({ width, height: 900 });
      await page.evaluate(() => document.fonts.ready.then(() => true));
      await expect
        .poll(
          () =>
            page.evaluate(
              () =>
                document.documentElement.scrollWidth -
                document.documentElement.clientWidth,
            ),
          { timeout: 4000, message: `${path} must fit ${width}px` },
        )
        .toBeLessThanOrEqual(1);
      if (path === "/") {
        const menu = page.getByRole("button", { name: "Toggle menu" });
        if (width < 1024) await expect(menu).toBeVisible();
        else
          await expect(page.getByRole("navigation", { name: "Primary" })).toBeVisible();
        if (process.env.E2E_PREVIEW === "1" && width === 1440) {
          await page
            .getByAltText(/numbered draw balls/i)
            .evaluate((img: HTMLImageElement) => img.decode());
          await page.screenshot({
            path: "e2e/.app/megadraw.png",
            animations: "disabled",
          });
        }
      }
    });
  }
}

test("public, member and staff layouts fit phone through desktop", async ({
  page,
  app,
  browser,
}) => {
  for (const path of ["/", "/tables", "/tables/discovery-circle", "/signup"])
    await checkLayout(page, path);
  await login(page, "player@example.test", app.password);
  await checkLayout(page, "/dashboard");
  await checkLayout(page, "/dashboard/settings");
  const staff = await browser.newPage();
  try {
    await login(staff, "admin@aether.local", app.password, "/admin");
    await checkLayout(staff, "/admin");
    await checkLayout(staff, "/admin/tables/create");
  } finally {
    await staff.close();
  }
});

test("missing records, offline recovery and maintenance have actionable states", async ({
  page,
  app,
}) => {
  await page.goto("/tables/missing-table");
  await expect(page.getByRole("heading", { name: "Table unavailable" })).toBeVisible();
  await page.goto("/draws/000000000000000000000000");
  await expect(page.getByRole("heading", { name: "Draw unavailable" })).toBeVisible();
  await page.context().setOffline(true);
  await expect(page.getByText(/offline\. reconnect/i)).toBeVisible();
  await page.context().setOffline(false);
  await expect(page.getByText(/offline\. reconnect/i)).toBeHidden();
  await app.maintenance(true);
  try {
    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: "Scheduled maintenance" }),
    ).toBeVisible();
    await page.getByRole("link", { name: "Staff sign in" }).click();
    await expect(page.getByLabel("Password", { exact: true })).toBeVisible();
  } finally {
    await app.maintenance(false);
  }
});
