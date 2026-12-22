import type { Request, Response } from "express";
import type { Types } from "mongoose";
import { env } from "../config/env";
import type { UserRole } from "../types/user";
import { EmailVerificationToken, PasswordResetToken } from "../models/auth-token.model";
import { Session } from "../models/session.model";
import { User } from "../models/user.model";
import { AppError } from "../utils/app-error";
import { clearAuthCookies, setCsrfCookie, setRefreshCookie, setSessionCookie } from "../utils/cookies";
import { createId, createRawToken, hashToken } from "../utils/crypto";
import { recordAudit } from "./audit.service";
import { sendPasswordResetEmail, sendVerificationEmail } from "./email.service";
import { notify } from "./notify.service";
import { hashPassword, verifyPassword } from "./password.service";
import { signupPolicy } from "./signup-policy.service";
import { signAccessToken } from "./token.service";
import { toPublicUser } from "./user-serializer";

const VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000;
const RESET_TTL_MS = 60 * 60 * 1000;
const MAX_FAILURES = 5;
const LOCK_MS = 15 * 60 * 1000;
const SECURITY_PAGE = "/dashboard/security";

type SessionUser = { _id: Types.ObjectId; role: UserRole; emailVerified: boolean };

async function securityNotice(id: string, title: string, body: string) {
  await notify(id, "security", title, body, SECURITY_PAGE);
}

async function sendLink(user: { _id: Types.ObjectId; email: string }, purpose: "verify" | "reset") {
  const token = createRawToken();
  const verify = purpose === "verify";
  const model = verify ? EmailVerificationToken : PasswordResetToken;
  await model.updateOne(
    { userId: user._id },
    { $set: {
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + (verify ? VERIFICATION_TTL_MS : RESET_TTL_MS)),
    } },
    { upsert: true },
  );
  const send = verify ? sendVerificationEmail : sendPasswordResetEmail;
  await send(user.email, token);
}

function sessionDurationMs(rememberMe: boolean) {
  const days = rememberMe ? env.SESSION_REMEMBER_DAYS : env.SESSION_DAYS;
  return days * 24 * 60 * 60 * 1000;
}

function requestMeta(req: Request) {
  return {
    userAgent: (req.get("user-agent") ?? "").slice(0, 400),
    ip: req.ip ?? "",
  };
}

function writeSessionCookies(
  res: Response,
  user: SessionUser,
  jti: string,
  refreshToken: string,
  expiresAt: Date,
) {
  const remaining = Math.floor((expiresAt.getTime() - Date.now()) / 1000);
  if (remaining < 1) throw new AppError("Session expired", 401);
  const accessSeconds = Math.min(env.ACCESS_TOKEN_MINUTES * 60, remaining);
  const access = signAccessToken({
    sub: user._id.toString(),
    role: user.role,
    emailVerified: user.emailVerified,
    jti,
  }, accessSeconds);
  setSessionCookie(res, access, accessSeconds * 1000);
  setRefreshCookie(res, refreshToken, remaining * 1000);
}

export async function issueSession(
  req: Request,
  res: Response,
  user: SessionUser,
  rememberMe: boolean,
) {
  const jti = createId();
  const refreshToken = createRawToken();
  const maxAgeMs = sessionDurationMs(rememberMe);
  const expiresAt = new Date(Date.now() + maxAgeMs);
  const meta = requestMeta(req);

  await Session.create({
    userId: user._id,
    jti,
    refreshTokenHash: hashToken(refreshToken),
    expiresAt,
    rememberMe,
    userAgent: meta.userAgent,
    ip: meta.ip,
  });

  const csrfToken = createRawToken(24);
  writeSessionCookies(res, user, jti, refreshToken, expiresAt);
  setCsrfCookie(res, csrfToken, maxAgeMs);

  return { csrfToken };
}

function refreshHash(req: Request) {
  const cookie = req.cookies?.[env.REFRESH_COOKIE_NAME];
  return typeof cookie === "string" && /^[a-f0-9]{64}$/.test(cookie) ? hashToken(cookie) : null;
}

export async function refreshSession(req: Request, res: Response) {
  const current = refreshHash(req);
  if (!current) throw new AppError("Session expired", 401);
  const replacement = createRawToken();
  const now = new Date();
  // Compare and replace in one operation: only one request can spend this token.
  const session = await Session.findOneAndUpdate(
    { refreshTokenHash: current, revokedAt: null, expiresAt: { $gt: now } },
    { $set: { refreshTokenHash: hashToken(replacement), lastRefreshedAt: now } },
    { returnDocument: "after" },
  );
  if (!session) throw new AppError("Session expired", 401);
  const user = await User.findById(session.userId);
  if (!user?.isActive) {
    await Session.updateOne({ _id: session._id }, { $set: { revokedAt: now } });
    throw new AppError("Account unavailable", 423);
  }
  writeSessionCookies(res, user, session.jti, replacement, session.expiresAt);
  await recordAudit({ actorId: user._id, action: "auth.refresh", entityType: "session", entityId: session.id, req });
  return toPublicUser(user);
}

export async function registerUser(
  req: Request,
  res: Response,
  input: {
    fullName: string;
    username?: string;
    email: string;
    mobileNumber: string;
    password: string;
    termsAccepted: boolean;
    ageConfirmed: boolean;
    confirmedMinAge?: number;
    jurisdiction: string;
  },
) {
  if (!input.termsAccepted) {
    throw new AppError("You must accept the terms to create an account", 400);
  }
  const policy = await signupPolicy();
  if (!policy.allowSignups) throw new AppError("Registration is temporarily closed", 403);
  if (!input.ageConfirmed || (input.confirmedMinAge ?? 18) !== policy.minAge) {
    throw new AppError(`Confirm you are at least ${policy.minAge}. Refresh the page to check eligibility.`, 400);
  }
  if (!policy.jurisdictions.includes(input.jurisdiction)) {
    throw new AppError("Registration is unavailable in this jurisdiction", 403);
  }

  const email = input.email.toLowerCase();
  const username = input.username?.toLowerCase();

  const existingEmail = await User.findOne({ email }).lean();
  if (existingEmail) {
    throw new AppError("An account with this email already exists", 409);
  }

  if (username) {
    const existingUsername = await User.findOne({ username }).lean();
    if (existingUsername) {
      throw new AppError("That username is already taken", 409);
    }
  }

  const user = await User.create({
    fullName: input.fullName,
    username,
    email,
    mobileNumber: input.mobileNumber,
    passwordHash: await hashPassword(input.password),
    role: "user",
    emailVerified: false,
    jurisdiction: input.jurisdiction,
    ageConfirmed: true,
    confirmedMinAge: policy.minAge,
    termsAcceptedAt: new Date(),
    lastLoginAt: new Date(),
    lastLoginIp: req.ip ?? "",
    isActive: true,
  }).catch((error: unknown) => {
    if (error instanceof Error && "code" in error && error.code === 11000) {
      throw new AppError("That email or username is already registered", 409);
    }
    throw error;
  });

  await notify(user.id, "system", "Welcome to MegaDraw", "Confirm your email to finish setting up your account.", "/verify-email");
  await sendLink(user, "verify");
  await issueSession(req, res, user, false);
  await recordAudit({
    actorId: user._id,
    action: "auth.register",
    entityType: "user",
    entityId: user._id.toString(),
    req,
  });

  return toPublicUser(user);
}

function loginAllowed(now: Date) {
  return { $or: [{ lockedUntil: null }, { lockedUntil: { $lte: now } }] };
}

const clearFailures = { failedLoginAttempts: 0, lockedUntil: null };
const lockedMessage = "Sign-in is temporarily locked. Try again in 15 minutes or reset your password.";

export async function loginUser(
  req: Request,
  res: Response,
  input: { identifier: string; password: string; rememberMe: boolean },
) {
  const identifier = input.identifier.trim().toLowerCase();
  const user = await User.findOne({
    $or: [{ email: identifier }, { username: identifier }],
  }).select("+passwordHash +lockedUntil");

  if (!user) {
    // Keep nonexistent accounts on the same expensive password path.
    await hashPassword(input.password);
    throw new AppError("Invalid credentials", 401);
  }

  if (user.lockedUntil && user.lockedUntil > new Date()) throw new AppError(lockedMessage, 423);
  const matches = await verifyPassword(user.passwordHash, input.password);
  const now = new Date();
  const account = { _id: user._id, passwordHash: user.passwordHash, ...loginAllowed(now) };
  if (!matches) {
    const failed = await User.findOneAndUpdate(
      account,
      [
        { $set: { failedLoginAttempts: { $add: [
          { $cond: ["$lockedUntil", 0, { $ifNull: ["$failedLoginAttempts", 0] }] }, 1,
        ] } } },
        { $set: { lockedUntil: { $cond: [
          { $gte: ["$failedLoginAttempts", MAX_FAILURES] }, new Date(now.getTime() + LOCK_MS), null,
        ] } } },
      ],
      { returnDocument: "after", updatePipeline: true },
    ).select("+lockedUntil");
    await recordAudit({
      actorId: user._id,
      action: failed?.lockedUntil ? "auth.login_locked" : "auth.login_failed",
      entityType: "user",
      entityId: user._id.toString(),
      req,
    });
    if (failed?.lockedUntil) {
      await securityNotice(user.id, "Sign-in temporarily locked", "Five failed sign-in attempts triggered a 15-minute lock. Reset your password if this wasn't you.");
      throw new AppError(lockedMessage, 423);
    }
    throw new AppError("Invalid credentials", 401);
  }

  if (!user.isActive) throw new AppError("Account unavailable. Contact support.", 423);
  const signedIn = await User.findOneAndUpdate(
    { ...account, isActive: true },
    { $set: { ...clearFailures, lastLoginAt: now, lastLoginIp: req.ip ?? "" } },
    { returnDocument: "after" },
  );
  if (!signedIn) throw new AppError("Unable to sign in. Please try again.", 401);

  await issueSession(req, res, signedIn, input.rememberMe);
  await securityNotice(user.id, "New sign-in", "Someone signed in to your MegaDraw account. Review your sessions if this wasn't you.");
  await recordAudit({
    actorId: user._id,
    action: "auth.login",
    entityType: "user",
    entityId: user._id.toString(),
    metadata: { rememberMe: input.rememberMe },
    req,
  });

  return toPublicUser(signedIn);
}

export async function changeUserPassword(
  userId: string,
  input: { currentPassword: string; password: string },
) {
  const user = await User.findById(userId).select("+passwordHash");
  if (!user) throw new AppError("Account not found", 404);

  const matches = await verifyPassword(user.passwordHash, input.currentPassword);
  if (!matches) {
    throw new AppError("Current password is incorrect", 400);
  }

  const result = await User.updateOne(
    { _id: user._id, passwordHash: user.passwordHash, isActive: true },
    { $set: { ...clearFailures, passwordHash: await hashPassword(input.password) } },
  );
  if (!result.matchedCount) throw new AppError("Please sign in again", 401);
  await PasswordResetToken.deleteMany({ userId });
  await revokeAllSessions(userId);
  await securityNotice(userId, "Password changed", "Your password changed and all devices were signed out.");
}

export async function updateUserProfile(
  userId: string,
  input: {
    fullName?: string;
    username?: string;
    mobileNumber?: string;
    avatarColor?: "emerald" | "violet" | "gold" | "slate" | "sky";
    notificationPreferences?: { email?: boolean; inApp?: boolean };
  },
) {
  const user = await User.findById(userId);
  if (!user) throw new AppError("Account not found", 404);

  if (input.username !== undefined) {
    const username = input.username.toLowerCase();
    if (user.username !== username) {
      const existing = await User.findOne({ username, _id: { $ne: user._id } });
      if (existing) {
        throw new AppError("That username is already taken", 409);
      }
      user.username = username;
    }
  }
  if (input.fullName !== undefined) user.fullName = input.fullName;
  if (input.mobileNumber !== undefined) user.mobileNumber = input.mobileNumber;
  if (input.avatarColor !== undefined) user.avatarColor = input.avatarColor;
  if (input.notificationPreferences) {
    const prev = user.notificationPreferences ?? { email: true, inApp: true };
    user.notificationPreferences = {
      email: input.notificationPreferences.email ?? prev.email,
      inApp: input.notificationPreferences.inApp ?? prev.inApp,
    };
  }

  await user.save();
  return user;
}

export async function revokeAllSessions(userId: string, exceptJti?: string) {
  const query: Record<string, unknown> = { userId, revokedAt: null };
  if (exceptJti) query.jti = { $ne: exceptJti };
  await Session.updateMany(query, { $set: { revokedAt: new Date() } });
  if (exceptJti) await securityNotice(userId, "Other devices signed out", "All other sessions have been revoked.");
}

export async function listUserSessions(userId: string) {
  const sessions = await Session.find({
    userId,
    revokedAt: null,
    expiresAt: { $gt: new Date() },
  }).sort({ createdAt: -1 });

  return sessions.map((s) => ({
    id: s.jti,
    userAgent: s.userAgent,
    ip: s.ip,
    rememberMe: s.rememberMe,
    createdAt: s.createdAt.toISOString(),
    expiresAt: s.expiresAt.toISOString(),
  }));
}

export async function logoutUser(req: Request, res: Response) {
  const refreshTokenHash = refreshHash(req);
  const filter = req.user ? { jti: req.user.jti } : refreshTokenHash ? { refreshTokenHash } : null;
  const session = filter && await Session.findOneAndUpdate(
    { ...filter, revokedAt: null },
    { $set: { revokedAt: new Date() } },
  );
  clearAuthCookies(res);

  if (session) {
    await recordAudit({
      actorId: session.userId,
      action: "auth.logout",
      entityType: "user",
      entityId: session.userId.toString(),
      req,
    });
  }
}

export async function requestPasswordReset(email: string, req?: Request) {
  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user || !user.isActive) {
    return;
  }

  await sendLink(user, "reset");
  await securityNotice(user.id, "Password reset requested", "If you didn't request this email, ignore it. Your password hasn't changed.");
  await recordAudit({ actorId: user._id, action: "auth.reset_requested", entityType: "user", entityId: user.id, req });
}

export async function resetPassword(token: string, password: string, req?: Request) {
  const link = await PasswordResetToken.findOneAndDelete({
    tokenHash: hashToken(token), expiresAt: { $gt: new Date() },
  });
  const invalid = new AppError("This reset link is invalid or has expired", 400);
  if (!link) throw invalid;
  const user = await User.findOneAndUpdate(
    { _id: link.userId, isActive: true },
    { $set: { ...clearFailures, passwordHash: await hashPassword(password) } },
  );
  if (!user) throw invalid;
  await revokeAllSessions(user.id);
  await securityNotice(user.id, "Password reset", "Your password was reset and all devices were signed out.");
  await recordAudit({ actorId: user._id, action: "auth.password_reset", entityType: "user", entityId: user.id, req });
}

export async function verifyEmail(token: string, req?: Request) {
  const link = await EmailVerificationToken.findOneAndDelete({
    tokenHash: hashToken(token), expiresAt: { $gt: new Date() },
  });
  const invalid = new AppError("This verification link is invalid or has expired", 400);
  if (!link) throw invalid;
  const user = await User.findOneAndUpdate(
    { _id: link.userId, emailVerified: false, isActive: true },
    { $set: { emailVerified: true } },
    { returnDocument: "after" },
  );

  if (!user) throw invalid;
  await notify(user.id, "system", "Email verified", "Your email is confirmed. You can now join eligible tables.", "/tables");
  await recordAudit({ actorId: user._id, action: "auth.email_verify", entityType: "user", entityId: user.id, req });

  return toPublicUser(user);
}

export async function resendVerification(userId: string, req?: Request) {
  const user = await User.findById(userId);

  if (!user) {
    throw new AppError("Account not found", 404);
  }

  if (user.emailVerified) {
    throw new AppError("Email is already verified", 400);
  }

  await sendLink(user, "verify");
  await recordAudit({ actorId: user._id, action: "auth.verification_resent", entityType: "user", entityId: user.id, req });
}
