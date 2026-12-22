import request from "supertest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { app } from "../server";
import { allowedOrigins, env } from "../config/env";
import { EmailVerificationToken, PasswordResetToken } from "../models/auth-token.model";
import { Notification } from "../models/notification.model";
import { getPlatformSettings } from "../models/platform-settings.model";
import { Session } from "../models/session.model";
import { User } from "../models/user.model";
import { passwordResetRateLimit, registrationRateLimit } from "../middleware/rate-limit";
import * as mail from "../services/email.service";
import { hashToken } from "../utils/crypto";

const root = "/api/v1/auth";
const origin = allowedOrigins[0];
const form = {
  fullName: "Test Member",
  email: "test.user@example.com",
  mobileNumber: "+1 555 010 2030",
  password: strongPassword(),
  confirmPassword: strongPassword(),
  termsAccepted: true,
  ageConfirmed: true,
  jurisdiction: "IN",
};

beforeEach(() => {
  vi.spyOn(mail, "sendVerificationEmail").mockResolvedValue();
  vi.spyOn(mail, "sendPasswordResetEmail").mockResolvedValue();
  vi.spyOn(mail, "sendNotificationEmail").mockResolvedValue(true);
});

afterEach(() => {
  vi.restoreAllMocks();
  for (const limiter of [passwordResetRateLimit, registrationRateLimit]) {
    limiter.resetKey("127.0.0.1");
    limiter.resetKey("::/56");
  }
});

function strongPassword() {
  return "Ab1@aaaa";
}

type Agent = ReturnType<typeof request.agent>;

async function getCsrf(agent: Agent) {
  const res = await agent.get("/api/v1/auth/csrf");
  expect(res.status).toBe(200);
  return res.body.data.csrfToken as string;
}

function cookie(res: request.Response, name: string) {
  const cookies = res.headers["set-cookie"] as unknown as string[];
  return cookies.find((entry) => entry.startsWith(`${name}=`)) ?? "";
}

async function post(agent: Agent, path: string, body = {}) {
  const csrf = await getCsrf(agent);
  return agent.post(`${root}/${path}`).set({ Origin: origin, "x-csrf-token": csrf }).send(body);
}

describe("auth flow", () => {
  it("registers, logs in, fetches /me and logs out", async () => {
    const agent = request.agent(app);
    const csrf = await getCsrf(agent);

    const register = await agent
      .post("/api/v1/auth/register")
      .set("Origin", origin)
      .set("x-csrf-token", csrf)
      .send(form);

    expect(register.status).toBe(201);
    expect(register.body.data.user.email).toBe("test.user@example.com");
    expect(register.body.data.user).toMatchObject({ ageConfirmed: true, jurisdiction: "IN", emailVerified: false });
    expect(register.body.data.user).not.toHaveProperty("passwordHash");
    expect((await User.findOne().select("+passwordHash"))?.passwordHash).toMatch(/^\$argon2id\$/);

    const me1 = await agent.get("/api/v1/auth/me");
    expect(me1.status).toBe(200);
    expect(me1.body.data.user.email).toBe("test.user@example.com");

    // CSRF rotates after register, so refresh it before logout.
    const csrfForLogout = await getCsrf(agent);

    const logout = await agent
      .post("/api/v1/auth/logout")
      .set("Origin", origin)
      .set("x-csrf-token", csrfForLogout);
    expect(logout.status).toBe(200);

    const me2 = await agent.get("/api/v1/auth/me");
    expect(me2.status).toBe(401);

    const csrf2 = await getCsrf(agent);

    const login = await agent
      .post("/api/v1/auth/login")
      .set("Origin", origin)
      .set("x-csrf-token", csrf2)
      .send({
        identifier: "test.user@example.com",
        password: strongPassword(),
        rememberMe: false,
      });
    expect(login.status).toBe(200);

    const me3 = await agent.get("/api/v1/auth/me");
    expect(me3.status).toBe(200);
  });

  it("rejects duplicate registrations", async () => {
    const agent = request.agent(app);
    const csrf = await getCsrf(agent);

    const payload = {
      ...form,
      fullName: "Dupe",
      email: "dupe@example.com",
      mobileNumber: "+1 555 010 2222",
      password: strongPassword(),
      confirmPassword: strongPassword(),
      termsAccepted: true,
    };

    const first = await agent
      .post("/api/v1/auth/register")
      .set("Origin", origin)
      .set("x-csrf-token", csrf)
      .send(payload);
    expect(first.status).toBe(201);

    const second = await request
      .agent(app)
      .post("/api/v1/auth/register")
      .set("Origin", origin)
      .set("Cookie", `${env.CSRF_COOKIE_NAME}=${csrf}`)
      .set("x-csrf-token", csrf)
      .send(payload);
    expect(second.status).toBe(409);
    expect((await post(agent, "register", { ...form, email: "other@example.org" })).status).toBe(201);
  });

  it("requires origin and CSRF even before login or with only a refresh cookie", async () => {
    const agent = request.agent(app);
    await agent.post(`${root}/register`).set("Origin", origin).send(form).expect(403);
    const csrf = await getCsrf(agent);
    await agent.post(`${root}/register`).set({ Origin: "https://other.invalid", "x-csrf-token": csrf }).send(form).expect(403);
    const registered = await post(agent, "register", form);
    const refresh = cookie(registered, env.REFRESH_COOKIE_NAME).split(";")[0];
    await request(app).post(`${root}/refresh`).set({ Origin: origin, Cookie: refresh }).expect(403);
  });

  it("rotates refresh credentials once, including concurrent renewal, and logs out without access", async () => {
    const agent = request.agent(app);
    const registered = await post(agent, "register", form);
    const access = cookie(registered, env.COOKIE_NAME);
    const original = cookie(registered, env.REFRESH_COOKIE_NAME);
    expect(access).toContain("HttpOnly");
    expect(access).toContain(`Max-Age=${env.ACCESS_TOKEN_MINUTES * 60}`);
    expect(original).toContain("HttpOnly");
    expect(original).toContain("SameSite=Lax");
    const csrf = await getCsrf(agent);
    const headers = (refresh: string) => ({
      Origin: origin, "x-csrf-token": csrf,
      Cookie: `${env.CSRF_COOKIE_NAME}=${csrf}; ${refresh.split(";")[0]}`,
    });
    const renew = () => request(app).post(`${root}/refresh`).set(headers(original));
    const responses = await Promise.all([renew(), renew()]);
    expect(responses.map((r) => r.status).sort()).toEqual([200, 401]);
    const success = responses.find((r) => r.status === 200)!;
    const replacement = cookie(success, env.REFRESH_COOKIE_NAME);
    expect(cookie(success, env.COOKIE_NAME)).not.toBe(access);
    expect(replacement).not.toBe(original);
    expect((await Session.findOne().select("+refreshTokenHash"))?.refreshTokenHash)
      .toBe(hashToken(replacement.split(";")[0].split("=")[1]));
    await renew().expect(401);
    const accessOnly = cookie(success, env.COOKIE_NAME).split(";")[0];
    await request(app).get(`${root}/me`).set("Cookie", accessOnly).expect(200);
    await request(app).post(`${root}/logout`).set(headers(replacement)).expect(200);
    await request(app).get(`${root}/me`).set("Cookie", accessOnly).expect(401);
    await request(app).post(`${root}/refresh`).set(headers(replacement)).expect(401);
  });

  it("revokes another device without interrupting the current session", async () => {
    const first = request.agent(app);
    const second = request.agent(app);
    await post(first, "register", form);
    expect((await post(second, "login", { identifier: form.email, password: form.password })).status).toBe(200);
    const list = await first.get("/api/v1/me/sessions").expect(200);
    expect(list.body.data.items.map((item: { isCurrent: boolean }) => item.isCurrent).sort()).toEqual([false, true]);
    await first.post("/api/v1/me/sessions/revoke-others")
      .set({ Origin: origin, "x-csrf-token": await getCsrf(first) }).expect(200);
    expect((await post(second, "refresh")).status).toBe(401);
    await second.get(`${root}/me`).expect(401);
    expect((await post(first, "refresh")).status).toBe(200);
  });

  it("enforces current signup policy and records the confirmed threshold", async () => {
    const settings = await getPlatformSettings();
    const agent = request.agent(app);
    settings.allowSignups = false;
    await settings.save();
    expect((await post(agent, "register", form)).status).toBe(403);
    settings.allowSignups = true;
    settings.jurisdictionsAllowed = ["IN", "US"];
    settings.jurisdictionsBlocked = ["us"];
    settings.minAge = 21;
    await settings.save();
    const policy = await agent.get(`${root}/signup-policy`).expect(200);
    expect(policy.body.data).toMatchObject({ minAge: 21, jurisdictions: ["IN"] });
    const eligible = { ...form, confirmedMinAge: 21 };
    expect((await post(agent, "register", form)).status).toBe(400);
    expect((await post(agent, "register", { ...eligible, ageConfirmed: false })).status).toBe(400);
    expect((await post(agent, "register", { ...eligible, jurisdiction: "US" })).status).toBe(403);
    expect((await post(agent, "register", { ...eligible, jurisdiction: "GB" })).status).toBe(403);
    expect((await post(agent, "register", eligible)).body.data.user.confirmedMinAge).toBe(21);
  });

  it("stores only a verification digest and accepts only the latest unexpired link once", async () => {
    const agent = request.agent(app);
    await post(agent, "register", form);
    const mailCalls = vi.mocked(mail.sendVerificationEmail).mock.calls;
    const first = mailCalls[0][1];
    expect((await EmailVerificationToken.findOne().select("+tokenHash"))?.tokenHash).toBe(hashToken(first));
    expect((await post(agent, "resend-verification")).status).toBe(200);
    expect((await post(agent, "verify-email", { token: first })).status).toBe(400);
    await EmailVerificationToken.updateOne({}, { expiresAt: new Date(0) });
    expect((await post(agent, "verify-email", { token: mailCalls[1][1] })).status).toBe(400);
    await post(agent, "resend-verification");
    const token = mailCalls[2][1];
    expect((await post(agent, "verify-email", { token })).body.data.user.emailVerified).toBe(true);
    expect((await post(agent, "verify-email", { token })).status).toBe(400);
    expect(await EmailVerificationToken.countDocuments()).toBe(0);
    expect(await Notification.exists({ title: "Email verified" })).toBeTruthy();
  });

  it("locks repeated failed logins, resets once, revokes sessions and allows username login", async () => {
    const agent = request.agent(app);
    await post(agent, "register", { ...form, username: "megafan" });
    for (let i = 1; i <= 5; i++) {
      expect((await post(agent, "login", { identifier: form.email, password: "wrong" })).status).toBe(i < 5 ? 401 : 423);
    }
    expect((await post(agent, "login", { identifier: "megafan", password: form.password })).status).toBe(423);
    const unknown = await post(agent, "forgot-password", { email: "absent@example.org" });
    const known = await post(agent, "forgot-password", { email: form.email });
    expect(unknown.body).toEqual(known.body);
    const token = vi.mocked(mail.sendPasswordResetEmail).mock.calls[0][1];
    expect((await PasswordResetToken.findOne().select("+tokenHash"))?.tokenHash).toBe(hashToken(token));
    const reset = { token, password: "Ab2@bbbb", confirmPassword: "Ab2@bbbb" };
    expect((await post(agent, "reset-password", reset)).status).toBe(200);
    expect((await post(agent, "reset-password", reset)).status).toBe(400);
    expect((await post(agent, "refresh")).status).toBe(401);
    await agent.get(`${root}/me`).expect(401);
    expect((await post(agent, "login", { identifier: "MEGAFAN", password: reset.password, rememberMe: true })).status).toBe(200);
    const sessions = await agent.get("/api/v1/me/sessions").expect(200);
    expect(sessions.body.data.items).toMatchObject([{ rememberMe: true, isCurrent: true }]);
    expect(await Notification.exists({ category: "security", title: "Password reset" })).toBeTruthy();
  });

  it("rejects expired sessions and reset links without waiting for TTL cleanup", async () => {
    const agent = request.agent(app);
    await post(agent, "register", form);
    await Session.updateOne({}, { expiresAt: new Date(0) });
    await agent.get(`${root}/me`).expect(401);
    expect((await post(agent, "refresh")).status).toBe(401);
    await post(agent, "forgot-password", { email: form.email });
    const token = vi.mocked(mail.sendPasswordResetEmail).mock.calls[0][1];
    await PasswordResetToken.updateOne({}, { expiresAt: new Date(0) });
    expect((await post(agent, "reset-password", { ...form, token })).status).toBe(400);
  });

  it("rate limits reset mail requests", async () => {
    const agent = request.agent(app);
    for (let i = 1; i <= 6; i++) {
      expect((await post(agent, "forgot-password", { email: form.email })).status).toBe(i <= 5 ? 200 : 429);
    }
  });

  it("blocks access to /admin without an admin session", async () => {
    const agent = request.agent(app);
    const res = await agent.get("/api/v1/admin/dashboard");
    expect(res.status).toBe(401);
  });
});
