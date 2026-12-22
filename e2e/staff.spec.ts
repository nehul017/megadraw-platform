import { randomUUID } from "node:crypto";
import { expect, login, test } from "./fixtures";

test("staff can find a member, suspend them and restore access", async ({
  page,
  app,
}) => {
  await login(page, "admin@aether.local", app.password, "/admin");
  await page.goto("/admin/users");
  const search = page.getByRole("searchbox");
  await search.fill("member@example.test");
  await search.press("Enter");
  await expect(page).toHaveURL(/\/admin\/users\?.*member/);
  await page.getByRole("link", { name: "Casey Green" }).click();
  await expect(page.getByRole("heading", { name: "Participation history" })).toBeVisible();
  const detail = page.url();
  await page.goto(`${detail}?participationPage=2&winsPage=2`);
  await page.getByRole("navigation", { name: "Participation pages" }).getByRole("link", { name: "Previous" }).click();
  await expect(page).toHaveURL(`${detail}?participationPage=1&winsPage=2#participation`);
  await page.getByRole("navigation", { name: "Winning pages" }).getByRole("link", { name: "Previous" }).click();
  await expect(page).toHaveURL(`${detail}?winsPage=1&participationPage=1#wins`);
  const suspend = page.getByRole("button", { name: /suspend account/i });
  await page.getByLabel(/suspension reason/i).fill("Temporary test suspension");
  await suspend.click();
  const restore = page.getByRole("button", { name: /reactivate/i });
  await expect(restore).toBeVisible();
  await page.reload();
  await restore.click();
  await expect(suspend).toBeVisible();
});

test("staff create and close a table, then publish a member's result", async ({
  page: staff,
  browser,
  app,
}) => {
  const name = `Test Circle ${randomUUID().slice(0, 8)}`;
  await login(staff, "admin@aether.local", app.password, "/admin");
  await staff.goto("/admin/tables");
  await staff.getByRole("link", { name: /create table/i }).click();
  await staff.getByLabel(/^(table )?name$/i).fill(name);
  await staff.getByLabel(/summary/i).fill("Open table with one placement.");
  await staff.getByLabel(/maximum players/i).fill("5");
  await staff.getByLabel(/joining fee/i).fill("0");
  await staff.getByLabel(/enable bidding/i).uncheck();
  await staff.getByLabel(/number of winners/i).fill("1");
  await staff.getByRole("button", { name: "Split evenly" }).click();
  const tomorrow = new Date(Date.now() + 86_400_000).toISOString().slice(0, 16);
  await staff.getByLabel(/^draw time/i).fill(tomorrow);
  await staff.getByRole("button", { name: "Publish table" }).click();
  const confirm = staff.getByRole("dialog");
  await confirm.getByRole("checkbox").check();
  await confirm.getByRole("button", { name: "Publish", exact: true }).click();
  await expect(staff).toHaveURL(/\/admin\/tables\/[a-f0-9]{24}$/);
  await expect(staff.getByRole("heading", { name })).toBeVisible();

  // Use separate browser contexts so no staff session is shared with the member.
  const member = await browser.newPage();
  try {
    await login(member, "player@example.test", app.password);
    await member.goto("/tables");
    await member
      .getByRole("article")
      .filter({ hasText: name })
      .getByRole("link", { name: /join table|view table/i })
      .click();
    await member.getByRole("button", { name: /join table/i }).click();
    await member.getByRole("dialog").getByRole("button", { name: "Confirm" }).click();
    await expect(member.getByText("Your seat is reserved.")).toBeVisible();
    await member.goto("/dashboard/my-tables");
    await expect(member.getByText(name, { exact: true })).toBeVisible();

    const tableURL = staff.url();
    await staff.goto(`${tableURL}/participants`);
    await expect(staff.getByRole("link", { name: "Morgan Lee" })).toBeVisible();
    await expect(staff.getByRole("button", { name: "Release seat" })).toHaveCount(0);
    await staff.goto(tableURL);
    await staff.getByRole("button", { name: /close registration/i }).click();
    await expect(staff.getByRole("button", { name: /open registration/i })).toBeEnabled();
    const drawId = await app.makeDrawDue(name);
    await staff.goto(`/admin/draws/${drawId}`);
    await staff.getByRole("button", { name: "Execute draw" }).click();
    const publish = staff.getByRole("button", { name: "Publish", exact: true });
    await expect(publish).toBeDisabled();
    await staff.getByRole("button", { name: "Verify result" }).click();
    await publish.click();
    await staff.getByRole("button", { name: "Confirm publication" }).click();
    await expect(
      staff.getByRole("heading", { name: "Published placements" }),
    ).toBeVisible();

    await member.goto(`/draws/${drawId}`);
    await expect(member.getByRole("link", { name })).toBeVisible();
    await expect(member.getByText(/^Verified in your browser/i)).toBeVisible();
    await member.goto("/dashboard/results");
    await expect(member.getByText(name, { exact: true })).toBeVisible();
    await expect(member.getByText(/#1$/)).toBeVisible();
  } finally {
    await member.close();
  }
});
