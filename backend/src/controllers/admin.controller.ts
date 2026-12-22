import type { NextFunction, Request, Response } from "express";
import {
  broadcastNotification,
  cancelTable,
  closeRegistration,
  createTable,
  deleteDraftTable,
  getAdminDashboard,
  getSecurityOverview,
  saveAdminSettings,
  getAdminTable,
  getUserDetail,
  listAuditLogs,
  listAdminParticipants,
  listUsers,
  openRegistration,
  updateTable,
  updateUserStatus,
} from "../services/admin.service";
import { listAdminTables } from "../services/table.service";
import { cancelDraw, executeDraw, publishDraw, verifyAdminDraw } from "../services/draw-engine.service";
import { drawResponse, getAdminDrawDetail, listAdminDraws } from "../services/draws.service";
import { writeAdminRoles } from "../types/user";
import { getPlatformSettings, lockedMoneyFlags } from "../models/platform-settings.model";
import type { UserRole } from "../types/user";
import { AppError } from "../utils/app-error";

function body<T>(req: Request) {
  return req.validated?.body as T;
}

function params<T>(req: Request) {
  return req.validated?.params as T;
}

function query<T>(req: Request) {
  return req.validated?.query as T;
}

// ---------- dashboard ----------

export async function dashboard(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new AppError("Authentication required", 401);
    const data = await getAdminDashboard(req.user.role);
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

// ---------- tables ----------

export async function listTablesHandler(req: Request, res: Response) {
  const data = await listAdminTables(query(req));
  res.json({ success: true, data });
}

export async function listParticipantsHandler(req: Request, res: Response) {
  const { id } = params<{ id: string }>(req);
  const data = await listAdminParticipants(id, query(req));
  res.json({ success: true, data });
}

export async function cancelTableHandler(req: Request, res: Response) {
  if (!req.user) throw new AppError("Authentication required", 401);
  const { id } = params<{ id: string }>(req);
  const table = await cancelTable(req, id, body<{ reason: string }>(req).reason, req.user.id);
  res.json({ success: true, data: { table } });
}

export async function createTableHandler(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new AppError("Authentication required", 401);
    const table = await createTable(
      req,
      body<Parameters<typeof createTable>[1]>(req),
      req.user.id,
    );
    res.status(201).json({ success: true, data: { table } });
  } catch (error) {
    next(error);
  }
}

export async function getTableHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = params<{ id: string }>(req);
    const data = await getAdminTable(id);
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function updateTableHandler(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new AppError("Authentication required", 401);
    const { id } = params<{ id: string }>(req);
    const table = await updateTable(req, id, body(req), req.user.id);
    res.status(200).json({ success: true, data: { table } });
  } catch (error) {
    next(error);
  }
}

export async function deleteTableHandler(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new AppError("Authentication required", 401);
    const { id } = params<{ id: string }>(req);
    await deleteDraftTable(req, id, req.user.id);
    res.status(200).json({ success: true, data: { deleted: true } });
  } catch (error) {
    next(error);
  }
}

export async function openRegistrationHandler(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new AppError("Authentication required", 401);
    const { id } = params<{ id: string }>(req);
    const table = await openRegistration(req, id, req.user.id);
    res.status(200).json({ success: true, data: { table } });
  } catch (error) {
    next(error);
  }
}

export async function closeRegistrationHandler(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new AppError("Authentication required", 401);
    const { id } = params<{ id: string }>(req);
    const table = await closeRegistration(req, id, req.user.id);
    res.status(200).json({ success: true, data: { table } });
  } catch (error) {
    next(error);
  }
}

// ---------- draws ----------

export async function listDraws(req: Request, res: Response, next: NextFunction) {
  try {
    const q = query<{ page?: number; pageSize?: number; status?: string }>(req) ?? {};
    const data = await listAdminDraws(q);
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function adminDrawDetailHandler(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new AppError("Authentication required", 401);
    const { id } = params<{ id: string }>(req);
    const data = await getAdminDrawDetail(id, writeAdminRoles.includes(req.user.role));
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function executeDrawHandler(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new AppError("Authentication required", 401);
    const { id } = params<{ id: string }>(req);
    const result = await executeDraw({
      drawId: id,
      actorId: req.user.id,
      req,
    });
    res.status(200).json({ success: true, data: { draw: await drawResponse(result.draw) } });
  } catch (error) {
    next(error);
  }
}

export async function publishDrawHandler(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new AppError("Authentication required", 401);
    const { id } = params<{ id: string }>(req);
    const draw = await publishDraw(id, req.user.id, req);
    res.status(200).json({ success: true, data: { draw: await drawResponse(draw) } });
  } catch (error) {
    next(error);
  }
}

export async function cancelDrawHandler(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new AppError("Authentication required", 401);
    const { id } = params<{ id: string }>(req);
    const payload = body<{ reason: string }>(req);
    const draw = await cancelDraw(id, payload.reason, req.user.id, req);
    res.status(200).json({ success: true, data: { draw: await drawResponse(draw) } });
  } catch (error) {
    next(error);
  }
}

export async function verifyDrawHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = params<{ id: string }>(req);
    if (!req.user) throw new AppError("Authentication required", 401);
    const report = await verifyAdminDraw(id, req.method === "POST" ? req.user.id : undefined, req);
    res.status(200).json({ success: true, data: { report } });
  } catch (error) {
    next(error);
  }
}

// ---------- users ----------

export async function listUsersHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const q = query<Parameters<typeof listUsers>[0]>(req) ?? {};
    const data = await listUsers(q);
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function userDetailHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = params<{ id: string }>(req);
    const data = await getUserDetail(id, query(req));
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function updateUserHandler(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new AppError("Authentication required", 401);
    const { id } = params<{ id: string }>(req);
    const payload = body<{
      isActive?: boolean;
      suspensionReason?: string;
      role?: UserRole;
    }>(req);
    const user = await updateUserStatus(req, id, payload);
    res.status(200).json({
      success: true,
      data: {
        user: {
          id: user._id.toString(),
          isActive: user.isActive,
          role: user.role,
          suspensionReason: user.suspensionReason,
        },
      },
    });
  } catch (error) {
    next(error);
  }
}

// ---------- audit ----------

export async function auditLogsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const q = query<Parameters<typeof listAuditLogs>[0]>(req) ?? {};
    const data = await listAuditLogs(q);
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

// ---------- notifications ----------

export async function broadcastHandler(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new AppError("Authentication required", 401);
    const payload = body<{ title: string; body: string; href?: string }>(req);
    const result = await broadcastNotification(req, payload, req.user.id);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

// ---------- settings ----------

export async function securityOverview(_req: Request, res: Response, next: NextFunction) {
  try {
    const data = await getSecurityOverview();
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function getSettings(_req: Request, res: Response, next: NextFunction) {
  try {
    const doc = await getPlatformSettings();
    res.status(200).json({
      success: true,
      data: {
        settings: {
          platformName: doc.platformName,
          logoUrl: doc.logoUrl,
          tagline: doc.tagline,
          maintenanceMode: doc.maintenanceMode,
          allowSignups: doc.allowSignups,
          ...lockedMoneyFlags,
          emailSenderName: doc.emailSenderName,
          emailReplyTo: doc.emailReplyTo,
          emailNotificationsEnabled: doc.emailNotificationsEnabled,
          inAppNotificationsEnabled: doc.inAppNotificationsEnabled,
          requireEmailVerification: doc.requireEmailVerification,
          requireVerifiedStaff: doc.requireVerifiedStaff,
          minAge: doc.minAge,
          jurisdictionsAllowed: doc.jurisdictionsAllowed,
          jurisdictionsBlocked: doc.jurisdictionsBlocked,
          supportEmail: doc.supportEmail,
          announcement: doc.announcement,
        },
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function updateSettings(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new AppError("Authentication required", 401);
    await saveAdminSettings(req, body(req));
    res.status(200).json({ success: true, data: { updated: true } });
  } catch (error) {
    next(error);
  }
}

