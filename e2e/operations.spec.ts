import { expect, login, test } from "./fixtures";

test("an editor reviews and publishes an announcement on the public homepage", async ({
  page,
  browser,
  app,
}) => {
  await login(page, "admin@aether.local", app.password, "/admin");
  await page.goto("/admin/content");
  await page.getByRole("button", { name: "New entry" }).click();
  const title = "Registration notice";
  await page.getByLabel("Placement key").fill("registration-notice");
  await page.getByLabel("Title", { exact: true }).fill(title);
  await page
    .getByLabel("Body", { exact: true })
    .fill("Tables are open for demo participation.");
  await page.getByRole("checkbox", { name: "Published" }).check();
  await page.getByRole("button", { name: "Review changes" }).click();
  await page
    .getByRole("dialog", { name: "Publish changes?" })
    .getByRole("button", { name: "Confirm" })
    .click();
  await expect(page.getByRole("button", { name: /Registration notice/ })).toBeVisible();
  // Visitors read it on the homepage, members in the lobby.
  const visitor = await browser.newPage();
  try {
    await visitor.goto("/");
    await expect(visitor.getByRole("heading", { name: title })).toBeVisible();
  } finally {
    await visitor.close();
  }
  await page.goto("/");
  await expect(page).toHaveURL("/lobby");
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
});

test("a member opens a support ticket and receives the staff reply", async ({
  page,
  browser,
  app,
}) => {
  await login(page, "player@example.test", app.password);
  await page.goto("/dashboard/support");
  await page.getByRole("link", { name: "New ticket" }).click();
  await page.getByLabel("Topic").selectOption({ index: 1 });
  const subject = "When will registration open?";
  await page.getByLabel("Subject").fill(subject);
  await page
    .getByLabel("Message", { exact: true })
    .fill("Please confirm the registration schedule for North Table.");
  await page.getByRole("button", { name: "Create ticket" }).click();
  await expect(page.getByRole("heading", { name: subject })).toBeVisible();
  const staff = await browser.newPage();
  try {
    await login(staff, "admin@aether.local", app.password, "/admin");
    await staff.goto("/admin/support");
    await staff.getByRole("link", { name: /When will registration open/ }).click();
    const reply = "The opening time is in the Schedule section of the table.";
    await staff.getByLabel("Reply", { exact: true }).fill(reply);
    await staff.getByRole("button", { name: "Send reply" }).click();
    await expect(staff.getByText(reply, { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Refresh", exact: true }).click();
    await expect(page.getByText(reply, { exact: true })).toBeVisible();
    await staff.getByLabel("Ticket status").selectOption("closed");
    await staff.getByRole("button", { name: "Save status" }).click();
    await expect(staff.getByText("This ticket is closed.")).toBeVisible();
    await page.reload();
    await expect(page.getByText("This ticket is closed.")).toBeVisible();
  } finally {
    await staff.close();
  }
});
