import type { NextFunction, Request, Response } from "express";
import { Notification } from "../models/notification.model";
import { Table } from "../models/table.model";
import { User } from "../models/user.model";
import {
  getDashboard,
  getMyParticipation,
  getMyResults,
  getPlatformStats,
  getPublicTable,
  joinTable,
  leaveTable,
  listPublicTables,
  listRecentWinners,
  listTableParticipants,
} from "../services/table.service";
import { toPublicUser } from "../services/user-serializer";
import { AppError } from "../utils/app-error";

function params<T>(req: Request) {
  return req.validated?.params as T;
}

function query<T>(req: Request) {
  return req.validated?.query as T;
}

// Public links use stable slugs. Also accept the table's Mongo identifier
// when following a reference from the staff console or an external client.
async function tableSlug(req: Request) {
  const { slug } = params<{ slug: string }>(req);
  if (!/^[a-f0-9]{24}$/.test(slug)) return slug;
  const table = await Table.findById(slug).select("slug").lean();
  return table?.slug ?? slug;
}

export async function listTables(req: Request, res: Response, next: NextFunction) {
  try {
    const q = query<Parameters<typeof listPublicTables>[0]>(req);
    const data = await listPublicTables(q);
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function getTable(req: Request, res: Response, next: NextFunction) {
  try {
    const slug = await tableSlug(req);
    const data = await getPublicTable(slug, req.user?.id);
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function listParticipants(req: Request, res: Response, next: NextFunction) {
  try {
    const slug = await tableSlug(req);
    const { limit } = query<{ limit?: number }>(req) ?? {};
    const participants = await listTableParticipants(slug, limit ?? 60);
    res.status(200).json({ success: true, data: { participants } });
  } catch (error) {
    next(error);
  }
}

export async function listWinners(req: Request, res: Response, next: NextFunction) {
  try {
    const { limit } = query<{ limit?: number }>(req) ?? {};
    const winners = await listRecentWinners(limit ?? 8);
    res.status(200).json({ success: true, data: { winners } });
  } catch (error) {
    next(error);
  }
}

export async function getStats(_req: Request, res: Response, next: NextFunction) {
  try {
    const stats = await getPlatformStats();
    res.status(200).json({ success: true, data: { stats } });
  } catch (error) {
    next(error);
  }
}

export async function joinTableHandler(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new AppError("Authentication required", 401);
    const slug = await tableSlug(req);
    const table = await joinTable(req, slug, req.user.id, req.validated?.body ?? {});
    res.status(200).json({ success: true, data: { table } });
  } catch (error) {
    next(error);
  }
}

export async function leaveTableHandler(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new AppError("Authentication required", 401);
    const slug = await tableSlug(req);
    const table = await leaveTable(req, slug, req.user.id);
    res.status(200).json({ success: true, data: { table } });
  } catch (error) {
    next(error);
  }
}

export async function dashboard(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new AppError("Authentication required", 401);

    const user = await User.findById(req.user.id);
    if (!user) throw new AppError("Authentication required", 401);

    const [catalog, notifications, unreadCount] = await Promise.all([
      getDashboard(req.user.id),
      Notification.find({ userId: user._id }).sort({ createdAt: -1 }).limit(8),
      Notification.countDocuments({ userId: user._id, readAt: null }),
    ]);

    res.status(200).json({
      success: true,
      data: {
        user: toPublicUser(user),
        ...catalog,
        unreadNotifications: unreadCount,
        notifications: notifications.map((item) => ({
          id: item._id.toString(),
          category: item.category,
          title: item.title,
          body: item.body,
          href: item.href || null,
          readAt: item.readAt ? item.readAt.toISOString() : null,
          createdAt: item.createdAt.toISOString(),
        })),
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function myParticipation(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new AppError("Authentication required", 401);
    const items = await getMyParticipation(req.user.id);
    res.status(200).json({ success: true, data: { items } });
  } catch (error) {
    next(error);
  }
}

export async function myResults(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new AppError("Authentication required", 401);
    const items = await getMyResults(req.user.id);
    res.status(200).json({ success: true, data: { items } });
  } catch (error) {
    next(error);
  }
}
