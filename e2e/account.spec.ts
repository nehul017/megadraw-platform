import { randomUUID } from "node:crypto";
import { expect, login, test } from "./fixtures";
import { apiURL } from "./ports";

test("sign up, verify email, log back in and save account changes", async ({
  page,
  app,
}) => {
  const email = `signup-${randomUUID()}@example.test`;
  await page.goto("/signup");
  await page.getByLabel(/full name/i).fill("Jamie Smith");
  await page.getByLabel(/email address/i).fill(email);
  await page.getByLabel(/mobile number/i).fill("+12025550147");
  await page.getByLabel(/^password/i).fill(app.password);
  await page.getByLabel(/^confirm password/i).fill(app.password);
  await page
    .getByRole("combobox", { name: /country|region|jurisdiction/i })
    .selectOption("US");
  await page.getByRole("checkbox", { name: /at least|18|age/i }).check();
  await page.getByRole("checkbox", { name: /terms/i }).check();
  await page.getByRole("button", { name: /create account/i }).click();
  await expect(page).toHaveURL("/verify-email");
  await page.goto(`/verify-email?token=${await app.verificationToken(email)}`);
  await page.getByRole("button", { name: /verify my email/i }).click();
  await expect(page.getByText(/email (is |has been )?verified/i)).toBeVisible();
  await page.getByRole("link", { name: /go to dashboard/i }).click();
  await expect(page).toHaveURL("/dashboard");
  await expect(page.getByRole("heading", { name: "Jamie Smith" })).toBeVisible();

  await page.goto("/logout");
  await page.getByRole("button", { name: /confirm logout/i }).click();
  await expect(page).toHaveURL("/");
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login\?next=/);

  await login(page, email, app.password);

  await page.goto("/dashboard/profile");
  const fullName = page.getByLabel(/full name/i);
  await expect(fullName).toHaveValue("Jamie Smith");
  await fullName.fill("Jamie Taylor");
  await page.getByRole("button", { name: /save changes/i }).click();
  await expect(page.getByText(/profile updated/i)).toBeVisible();
  await page.reload();
  await expect(fullName).toHaveValue("Jamie Taylor");

  await page.goto("/dashboard/notifications");
  await expect(page.getByRole("heading", { name: /email verified/i })).toBeVisible();
  const markAll = page.getByRole("button", { name: /mark all (as )?read/i });
  await markAll.click();
  await expect(
    page.getByRole("heading", { name: "0 unread", exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(markAll).toBeDisabled();
  await expect(page.getByText(/^0 unread$/i)).toBeVisible();
});

test("a verified member can reserve and release a seat", async ({ page, app }) => {
  await login(page, "player@example.test", app.password);
  await page.goto("/tables/discovery-circle");
  const join = page.getByRole("button", { name: /join table/i });
  await join.click();
  await page.getByRole("dialog").getByRole("button", { name: "Confirm" }).click();
  await expect(page.getByText("Your seat is reserved.")).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "Leave table" }).click();
  await page.getByRole("button", { name: "Confirm leave" }).click();
  await expect(join).toBeEnabled();
  await page.reload();
  await expect(join).toBeEnabled();
});

test("guests and ordinary members cannot open staff pages", async ({ page, app }) => {
  await page.goto("/admin/users");
  await expect(page).toHaveURL(/\/login\?next=/);
  await login(page, "player@example.test", app.password);
  await page.goto("/admin/users");
  await expect(page).toHaveURL("/dashboard");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const response = await page.request.get(`${apiURL}/api/v1/admin/users`);
  expect(response.status()).toBe(403);
});
