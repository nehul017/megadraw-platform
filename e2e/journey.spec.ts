import type { Page } from "@playwright/test";
import { expect, login, test } from "./fixtures";

const member = "player@example.test";

async function expectHomepage(page: Page) {
  await expect(page).toHaveURL("/");
  await expect(page.getByRole("heading", { level: 1, name: /enter the game\. find your table\./i })).toBeVisible();
  await expect(page.getByRole("banner").getByRole("link", { name: "Sign Up" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Casino" })).toHaveCount(0);
}

async function expectLobby(page: Page) {
  await expect(page).toHaveURL("/lobby");
  const casino = page.getByRole("navigation", { name: "Casino" });
  for (const name of [
    "Lobby", "All Tables", "Live Tables", "Upcoming Draws", "Draw Room",
    "My Tables", "My Results", "Winners", "Wallet", "How to Play", "Help Desk",
  ])
    await expect(casino.getByRole("link", { name, exact: true })).toBeVisible();
  const bar = page.getByRole("banner");
  await expect(bar.getByRole("button", { name: /notifications/i })).toBeVisible();
  await expect(bar.getByRole("link", { name: /wallet balance/i })).toBeVisible();
  await expect(bar.getByRole("button", { name: /account menu/i })).toBeVisible();
  await expect(page.getByRole("link", { name: "Sign Up" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Login", exact: true })).toHaveCount(0);
}

test("a visitor signs in, stays signed in, logs out and is locked out of the lobby", async ({ page, app }) => {
  test.setTimeout(180_000);
  await page.setViewportSize({ width: 1440, height: 900 });

  await test.step("1. the website opens on the public homepage", async () => {
    await page.goto("/");
    await expectHomepage(page);
    for (const name of ["Featured tables", "How it works", "Upcoming draws", "Recent winners", "Good questions"])
      await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "Discovery Circle" }).first()).toBeVisible();
    await expect(page.getByRole("link", { name: "Explore Tables" })).toHaveAttribute("href", "/tables");
  });

  await test.step("2. Login opens the login page", async () => {
    await page.getByRole("banner").getByRole("link", { name: "Login" }).click();
    await expect(page).toHaveURL("/login");
  });

  await test.step("3. signing in opens the lobby", async () => {
    await page.getByRole("textbox", { name: /email/i }).fill(member);
    await page.getByLabel("Password", { exact: true }).fill(app.password);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expectLobby(page);
  });

  await test.step("4. a refresh keeps the member signed in", async () => {
    await page.reload();
    await expectLobby(page);
    // The short session has run out; the longer one renews it.
    await page.waitForLoadState("networkidle");
    await page.context().clearCookies({ name: "aether_session" });
    await page.reload();
    await expectLobby(page);
  });

  await test.step("5. the homepage and sign-in pages send a member to the lobby", async () => {
    for (const path of ["/", "/login", "/signup", "/register"]) {
      // A real server redirect: members never see the visitors' page flash by.
      const response = await page.request.get(path, { maxRedirects: 0 });
      expect(response.status(), path).toBe(307);
      await page.goto(path);
      await expect(page).toHaveURL("/lobby");
    }
    await expectLobby(page);
    await page.waitForLoadState("networkidle");
    await page.context().clearCookies({ name: "aether_session" });
    await page.goto("/");
    await expectLobby(page);
  });

  await test.step("6. logging out returns to the homepage", async () => {
    await page.getByRole("banner").getByRole("button", { name: /account menu/i }).click();
    await page.getByRole("menuitem", { name: "Log out" }).click();
    await page.getByRole("button", { name: /confirm logout/i }).click();
    await expectHomepage(page);
    const cookies = (await page.context().cookies()).map((cookie) => cookie.name);
    expect(cookies).not.toContain("aether_session");
    expect(cookies).not.toContain("aether_refresh");
  });

  await test.step("7. the lobby now asks for a sign-in", async () => {
    await page.goto("/lobby");
    await expect(page).toHaveURL("/login?next=%2Flobby");
  });
});

test("the short addresses lead to the existing pages", async ({ page, app }) => {
  for (const [from, to] of [
    ["/register", "/signup"],
    ["/draw-room", "/draws"],
    ["/wallet", "/login?next=%2Fdashboard%2Fwallet"],
  ]) {
    await page.goto(from);
    await expect(page).toHaveURL(to);
  }
  // Signing in from a protected page returns there.
  await page.getByRole("textbox", { name: /email/i }).fill(member);
  await page.getByLabel("Password", { exact: true }).fill(app.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL("/dashboard/wallet");
  await page.goto("/wallet");
  await expect(page).toHaveURL("/dashboard/wallet");
});

test("shared pages use the website for visitors and the casino for members", async ({ page, app }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const website = page.getByRole("navigation", { name: "Primary" });
  const casino = page.getByRole("navigation", { name: "Casino" });
  for (const path of ["/tables", "/draws", "/winners"]) {
    await page.goto(path);
    await expect(website).toBeVisible();
    await expect(casino).toHaveCount(0);
  }
  await login(page, member, app.password);
  for (const path of ["/tables", "/draws", "/winners"]) {
    await page.goto(path);
    await expect(casino).toBeVisible();
    await expect(website).toHaveCount(0);
  }
});

test("a member can log out from the phone menu", async ({ page, app }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await login(page, member, app.password);
  await page.getByRole("button", { name: "Toggle menu" }).click();
  await page.getByRole("navigation", { name: "Mobile" }).getByRole("link", { name: "Log out" }).click();
  await page.getByRole("button", { name: /confirm logout/i }).click();
  await expectHomepage(page);
});
