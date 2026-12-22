import type { NextFunction, Request, Response } from "express";
import { Types } from "mongoose";
import { Notification, notificationItem } from "../models/notification.model";
import { User } from "../models/user.model";
import { emitUserNotification } from "../sockets/emit";
import { AppError } from "../utils/app-error";

function params<T>(req: Request) {
  return req.validated?.params as T;
}

export async function listNotifications(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new AppError("Authentication required", 401);

    const userId = req.user.id;
    const before = req.query.before;
    if (before !== undefined && (typeof before !== "string" || !Types.ObjectId.isValid(before))) {
      throw new AppError("Invalid notification cursor", 400);
    }
    const [items, unread, user] = await Promise.all([
      Notification.find({ userId, ...(before ? { _id: { $lt: before } } : {}) })
        .sort({ _id: -1 }).limit(51),
      Notification.countDocuments({ userId, readAt: null }),
      User.findById(userId).select("notificationPreferences").lean(),
    ]);

    res.status(200).json({
      success: true,
      data: {
        items: items.slice(0, 50).map(notificationItem),
        next: items.length > 50 ? items[49]._id.toString() : null,
        unread,
        preferences: {
          email: user?.notificationPreferences?.email ?? true,
          inApp: user?.notificationPreferences?.inApp ?? true,
        },
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function markNotificationRead(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new AppError("Authentication required", 401);
    const { id } = params<{ id: string }>(req);
    if (!Types.ObjectId.isValid(id)) throw new AppError("Invalid notification id", 400);

    const result = await Notification.updateOne(
      { _id: id, userId: req.user.id, readAt: null },
      { $set: { readAt: new Date() } },
    );
    if (!result.matchedCount && !await Notification.exists({ _id: id, userId: req.user.id })) {
      throw new AppError("Notification not found", 404);
    }
    await emitUserNotification(req.user.id, undefined, id);
    res.status(200).json({ success: true, data: { marked: true } });
  } catch (error) {
    next(error);
  }
}

export async function markAllNotificationsRead(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new AppError("Authentication required", 401);
    await Notification.updateMany(
      { userId: req.user.id, readAt: null },
      { $set: { readAt: new Date() } },
    );
    await emitUserNotification(req.user.id, undefined, "all");
    res.status(200).json({ success: true, data: { marked: true } });
  } catch (error) {
    next(error);
  }
}
