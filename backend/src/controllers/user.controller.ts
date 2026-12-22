import type { NextFunction, Request, Response } from "express";
import type { z } from "zod";
import { AuditLog } from "../models/audit-log.model";
import { MemberPreference } from "../models/member-preference.model";
import { User } from "../models/user.model";
import type { pauseSchema, preferencesSchema } from "../validators/member.validators";
import {
  changeUserPassword,
  listUserSessions,
  revokeAllSessions,
  updateUserProfile,
} from "../services/auth.service";
import { recordAudit } from "../services/audit.service";
import { toPublicUser } from "../services/user-serializer";
import { AppError } from "../utils/app-error";
import { clearAuthCookies } from "../utils/cookies";

function body<T>(req: Request) {
  return req.validated?.body as T;
}

export async function updateProfile(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new AppError("Authentication required", 401);
    const payload = body<{
      fullName?: string;
      username?: string;
      mobileNumber?: string;
      avatarColor?: "emerald" | "violet" | "gold" | "slate" | "sky";
      notificationPreferences?: { email?: boolean; inApp?: boolean };
    }>(req);
    const user = await updateUserProfile(req.user.id, payload);
    await recordAudit({
      actorId: req.user.id,
      action: "user.profile.update",
      entityType: "user",
      entityId: req.user.id,
      metadata: { fields: Object.keys(payload) },
      req,
    });
    res.status(200).json({ success: true, data: { user: toPublicUser(user) } });
  } catch (error) {
    next(error);
  }
}

export async function changePassword(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new AppError("Authentication required", 401);
    const payload = body<{
      currentPassword: string;
      password: string;
    }>(req);
    await changeUserPassword(req.user.id, payload);
    clearAuthCookies(res);
    await recordAudit({
      actorId: req.user.id,
      action: "user.password.change",
      entityType: "user",
      entityId: req.user.id,
      req,
    });
    res.status(200).json({ success: true, data: { changed: true } });
  } catch (error) {
    next(error);
  }
}

export async function listSessions(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new AppError("Authentication required", 401);
    const items = await listUserSessions(req.user.id);
    const current = req.user.jti;
    res.status(200).json({
      success: true,
      data: {
        items: items.map((s) => ({ ...s, isCurrent: s.id === current })),
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function revokeOtherSessions(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new AppError("Authentication required", 401);
    await revokeAllSessions(req.user.id, req.user.jti);
    await recordAudit({
      actorId: req.user.id,
      action: "user.sessions.revoke_others",
      entityType: "user",
      entityId: req.user.id,
      req,
    });
    res.status(200).json({ success: true, data: { revoked: true } });
  } catch (error) {
    next(error);
  }
}

export async function activityFeed(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new AppError("Authentication required", 401);

    const { page = 1 } = req.validated?.query as { page?: number };
    const pageSize = 25;
    const entries = await AuditLog.find({ actorId: req.user.id })
      .select("action entityType createdAt")
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize + 1);
    res.status(200).json({
      success: true,
      data: {
        hasMore: entries.length > pageSize,
        items: entries.slice(0, pageSize).map((e) => ({
          id: e._id.toString(),
          action: e.action,
          entityType: e.entityType,
          createdAt: e.createdAt.toISOString(),
        })),
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function getMe(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new AppError("Authentication required", 401);
    const user = await User.findById(req.user.id);
    if (!user) throw new AppError("Authentication required", 401);
    res.status(200).json({ success: true, data: { user: toPublicUser(user) } });
  } catch (error) {
    next(error);
  }
}

export async function getPreferences(req: Request, res: Response) {
  if (!req.user) throw new AppError("Authentication required", 401);
  const [preferences, user] = await Promise.all([
    MemberPreference.findOne({ userId: req.user.id }).select("+photo +verifiedMobileNumber"),
    User.findById(req.user.id).select("mobileNumber"),
  ]);
  if (!user) throw new AppError("Authentication required", 401);
  const until = preferences?.pausedUntil;
  res.json({
    success: true,
    data: {
      photo: preferences?.photo ?? null,
      mobileVerified: Boolean(user.mobileNumber && preferences?.verifiedMobileNumber === user.mobileNumber),
      hideContactDetails: preferences?.hideContactDetails ?? true,
      reduceMotion: preferences?.reduceMotion ?? false,
      pausedUntil: until && until > new Date() ? until.toISOString() : null,
    },
  });
}

export async function updatePreferences(req: Request, res: Response) {
  if (!req.user) throw new AppError("Authentication required", 401);
  const payload = body<z.infer<typeof preferencesSchema>>(req);
  await MemberPreference.updateOne(
    { userId: req.user.id },
    { $set: payload },
    { upsert: true, runValidators: true },
  );
  await recordAudit({
    actorId: req.user.id, action: "user.preferences.update", entityType: "user",
    entityId: req.user.id, metadata: { fields: Object.keys(payload) }, req,
  });
  res.json({ success: true, data: { updated: true } });
}

export async function pauseParticipation(req: Request, res: Response) {
  if (!req.user) throw new AppError("Authentication required", 401);
  const { days } = body<z.infer<typeof pauseSchema>>(req);
  // Even overlapping requests can only extend, never shorten, an existing break.
  const preferences = await MemberPreference.findOneAndUpdate(
    { userId: req.user.id },
    { $max: { pausedUntil: new Date(Date.now() + days * 86_400_000) } },
    { upsert: true, returnDocument: "after" },
  );
  await recordAudit({
    actorId: req.user.id, action: "user.participation.pause", entityType: "user",
    entityId: req.user.id, metadata: { days }, req,
  });
  res.json({ success: true, data: { pausedUntil: preferences.pausedUntil } });
}
