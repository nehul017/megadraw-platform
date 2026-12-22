import { expect, login, test } from "./fixtures";

test("casino table renders across phone and desktop, including reduced motion", async ({ browser }) => {
  for (const reducedMotion of ["no-preference", "reduce"] as const) {
    for (const width of [390, 1440]) {
      await test.step(`${width}px, ${reducedMotion}`, async () => {
        const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion });
        try {
          await page.goto("/tables/velvet-room");
          const table = page.getByTestId("casino-table");
          await expect(table).toBeVisible();
          await expect(table).toHaveAttribute("data-shape", "vip");
          // Headless Chromium may lack WebGL; the CSS table is the supported fallback.
          await expect(table).toHaveAttribute("data-renderer", /^(webgl|css)$/);
          const box = await table.boundingBox();
          expect(box!.width).toBeGreaterThan(width < 768 ? 300 : 600);
          await expect(table.getByText("Velvet Room").first()).toBeAttached();
          if (width < 768) await expect(table.getByText(/Showing 8 of 12 seats/)).toBeVisible();
          const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
          expect(overflow).toBeLessThanOrEqual(1);
        } finally {
          await page.close();
        }
      });
    }
  }
});

test("member takes a seat with demo credits, bids, and leaves through ledger entries", async ({ page, app }) => {
  await login(page, "member@example.test", app.password);
  await page.goto("/tables/velvet-room");
  await page.getByTestId("take-seat").click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Continue" }).click();
  await expect(dialog.getByText("Internal credit wallet")).toBeVisible();
  await expect(dialog.getByText(/Crypto participation is disabled/).first()).toBeVisible();
  await dialog.getByRole("button", { name: "Continue" }).click();
  await dialog.getByRole("button", { name: /Claim .* daily demo credits/ }).click();
  await expect(dialog.getByText("Available after joining")).toBeVisible();
  await dialog.getByRole("button", { name: "Continue" }).click();
  await expect(dialog.getByText(/do not improve your odds/)).toBeVisible();
  await dialog.getByRole("button", { name: "Continue" }).click();
  for (const label of [/demo credits with no monetary value/, /do not change my chance/, /read the table rules/])
    await dialog.getByLabel(label).check();
  await dialog.getByTestId("confirm-seat").click();
  await expect(page.getByText("Seat confirmed")).toBeVisible();
  await page.getByRole("button", { name: "Back to the table" }).click();
  await expect(page.getByText("Your seat is reserved")).toBeVisible();
  await expect(page.getByText("Total reserved")).toBeVisible();

  await page.getByRole("button", { name: "Leave table" }).click();
  await page.getByRole("button", { name: "Leave and release credits" }).click();
  await expect(page.getByTestId("take-seat")).toBeVisible();

  await page.goto("/dashboard/transactions");
  await expect(page.getByText(/Demo credit grant/i).first()).toBeVisible();
  await expect(page.getByText("Joining fee returned").first()).toBeVisible();
  await expect(page.getByText("Bid returned").first()).toBeVisible();
});
