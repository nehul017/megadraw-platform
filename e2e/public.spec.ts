import { expect, test } from "./fixtures";

test("the server renders the catalog without JavaScript", async ({ request }) => {
  // Next streams the route behind a loading boundary. Inspect the actual HTML,
  // not hydrated UI or a matching string embedded in the RSC payload.
  const response = await request.get("/tables", { timeout: 120_000 });
  await expect(response).toBeOK();
  expect(response.headers()["content-type"]).toContain("text/html");
  const html = (await response.text()).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
  expect(html).toContain("Discovery Circle");
  expect(html).toContain('href="/tables/discovery-circle"');
});

test("mobile menu opens, navigates to Play Tables and closes", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const toggle = page.getByRole("button", { name: "Toggle menu" });
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await page
    .getByRole("navigation", { name: "Mobile" })
    .getByRole("link", { name: "Play Tables" })
    .click();
  await expect(page).toHaveURL("/tables");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(page.getByRole("heading", { name: "Discovery Circle" })).toBeVisible();
});
