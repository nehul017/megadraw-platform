import type { Request } from "express";
import type { ClientSession, PipelineStage } from "mongoose";
import { TableConfigVersion } from "../models/table-config-version.model";
import { normalizeEconomy } from "./economy";
import { defaultTiers, hasEconomy } from "./payout.service";
import { assertUserChange } from "../middleware/authorize";
import { Session } from "../models/session.model";
import { getPlatformSettings, PlatformSettings } from "../models/platform-settings.model";
import type { CreateTableInput, SettingsUpdate } from "../validators/admin.validators";
import { AuditLog } from "../models/audit-log.model";
import { Draw } from "../models/draw.model";
import { DrawResult } from "../models/draw-result.model";
import { Participant } from "../models/participant.model";
import { Table, occupancyStatus, type TableDocument } from "../models/table.model";
import { User } from "../models/user.model";
import { AppError } from "../utils/app-error";
import { recordAudit } from "./audit.service";
import { cancelDraw, scheduleDraw } from "./draw-engine.service";
import { emitTableUpdate, syncTableRegistrations, withTableTransaction } from "./table.service";
import { broadcast } from "./notify.service";
import { toPublicTable } from "./table.serializer";
import type { UserRole } from "../types/user";

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export async function uniqueSlugFrom(name: string) {
  const base = slugify(name) || "table";
  let candidate = base;
  let suffix = 1;
  while (await Table.exists({ slug: candidate })) {
    candidate = `${base}-${suffix}`;
    suffix += 1;
  }
  return candidate;
}

// ---------- tables ----------

type EconomyDoc = TableDocument["economy"];

// Material rules freeze when registration can begin or anyone holds a seat.
export function financiallyLocked(table: Pick<TableDocument, "financialLockedAt" | "status" | "currentParticipants">) {
  return Boolean(table.financialLockedAt) || !["draft", "upcoming"].includes(table.status) || table.currentParticipants > 0;
}

function lockAt(status: string, economy: EconomyDoc) {
  return !["draft", "upcoming"].includes(status) && hasEconomy(economy) ? new Date() : null;
}

async function recordVersion(table: TableDocument, adminId: string, changedFields: string[], session: ClientSession | null) {
  await TableConfigVersion.create([{
    tableId: table._id, version: table.configVersion ?? 1, changedBy: adminId, changedFields,
    financialLocked: financiallyLocked(table), snapshot: toPublicTable(table),
  }], session ? { session } : {});
}

export async function listTableVersions(tableId: string) {
  const versions = await TableConfigVersion.find({ tableId }).sort({ version: -1 }).limit(100).lean();
  return versions.map((v) => ({
    version: v.version, changedBy: v.changedBy ? String(v.changedBy) : null, changedFields: v.changedFields,
    financialLocked: v.financialLocked, snapshot: v.snapshot, createdAt: v.createdAt.toISOString(),
  }));
}

function registrationState(table: TableDocument, input: Partial<CreateTableInput>, creating: boolean) {
  const now = new Date();
  const { registrationOpensAt: start, registrationClosesAt: end, drawScheduledAt: draw } = table;
  if (table.participationMode !== "free") throw new AppError("Paid entry is disabled", 400);
  if (table.winnerCount >= table.maxParticipants || table.currentParticipants > table.maxParticipants) {
    throw new AppError("Capacity must cover all participants and exceed the number of winners", 400);
  }
  if (draw <= now || (end && end > draw) || (start && start >= (end ?? draw))) {
    throw new AppError("Registration must open before closing and close by the future draw time", 400);
  }
  if (input.status === "draft" && !creating && table.status !== "draft") {
    throw new AppError("A published table cannot become a draft", 409);
  }
  if (input.status === "draft" || (!creating && table.status === "draft" && !input.status)) {
    return { status: "draft", registrationOpen: false } as const;
  }
  if (input.status === "closed" || (end && end <= now)) {
    if (input.registrationOpen || input.status === "open" || input.status === "upcoming") {
      throw new AppError("The registration window has ended", 409);
    }
    return { status: "closed", registrationOpen: false } as const;
  }
  if (start && start > now) {
    return { status: "upcoming", registrationOpen: false } as const;
  }
  if (input.status === "upcoming" && start) throw new AppError("Choose a future opening time", 400);
  if (input.status === "upcoming" || (creating && input.registrationOpen === false)) {
    return { status: "upcoming", registrationOpen: false } as const;
  }
  const open = input.status === "open" || (input.registrationOpen ??
    (creating || table.registrationOpen || (table.status === "upcoming" && !!start)));
  return {
    registrationOpen: open,
    status: open ? occupancyStatus(table.currentParticipants, table.maxParticipants)
      : table.status === "upcoming" && input.registrationOpen === undefined ? "upcoming" : "closed",
  } as const;
}

export async function createTable(
  req: Request,
  input: CreateTableInput,
  adminId: string,
) {
  const slug = await uniqueSlugFrom(input.name);
  const drawAt = new Date(input.drawScheduledAt);
  const economy = normalizeEconomy(input.economy, {
    winnerCount: input.winnerCount,
    closesAt: input.registrationClosesAt ? new Date(input.registrationClosesAt) : drawAt,
  });
  const table = await withTableTransaction(async (session) => {
    // Keep a new table private until its draw commitment exists on standalones.
    const created = new Table({ ...input, economy, slug, status: "draft", registrationOpen: false, createdBy: adminId });
    const state = registrationState(created, input, true);
    try {
      await created.save({ session });
    } catch (error) {
      if (error && typeof error === "object" && "code" in error && error.code === 11000) {
        throw new AppError("A table with this name was just created. Please retry.", 409);
      }
      throw error;
    }
    if (state.status === "draft") {
      await recordVersion(created, adminId, Object.keys(input), session);
      return created;
    }
    try {
      await scheduleDraw({ tableId: created.id, scheduledAt: created.drawScheduledAt, actorId: adminId, req, session });
      const published = await Table.findOneAndUpdate(
        { _id: created._id, status: "draft", updatedAt: created.updatedAt },
        { $set: { ...state, financialLockedAt: lockAt(state.status, created.economy) } }, { returnDocument: "after", session },
      ).orFail(new AppError("Table changed during creation", 409));
      await recordVersion(published, adminId, Object.keys(input), session);
      return published;
    } catch (error) {
      if (!session) {
        const deleted = await Table.deleteOne({ _id: created._id, status: "draft", updatedAt: created.updatedAt });
        if (deleted.deletedCount) await Draw.deleteOne({ tableId: created._id, status: "scheduled" });
      }
      throw error;
    }
  });

  emitTableUpdate(table);
  await recordAudit({
    actorId: adminId,
    action: "admin.table.create",
    entityType: "table",
    entityId: table._id.toString(),
    metadata: {
      maxParticipants: input.maxParticipants,
      winnerCount: input.winnerCount,
      slug,
    },
    req,
  });

  return toPublicTable(table);
}

export async function updateTable(
  req: Request,
  tableId: string,
  input: Partial<CreateTableInput>,
  adminId: string,
  action = "update",
) {
  const table = await withTableTransaction(async (session) => {
    const current = await Table.findById(tableId).session(session);
    if (!current) throw new AppError("Table not found", 404);
    if (["drawing", "completed", "cancelled"].includes(current.status) ||
        (action !== "update" && current.status === "draft")) {
      throw new AppError("This table cannot be changed in its current state", 409);
    }
    if (action === "open" && current.registrationOpensAt && current.registrationOpensAt > new Date()) {
      throw new AppError("Registration is scheduled for a later time", 409);
    }
    const before = current.toObject();
    const { status: requested, registrationOpen, economy: economyInput, ...rest } = input;
    const fields: Record<string, unknown> = { ...rest };
    const winnerChange = rest.winnerCount !== undefined && rest.winnerCount !== before.winnerCount;
    const locked = financiallyLocked(current);
    if (locked && (economyInput !== undefined || (winnerChange && hasEconomy(before.economy)))) {
      throw new AppError("Financial rules are locked once registration starts. Cancel and recreate the table to change them.", 409);
    }
    const winnerCount = rest.winnerCount ?? before.winnerCount;
    const closesAt = new Date(rest.registrationClosesAt ?? before.registrationClosesAt ?? rest.drawScheduledAt ?? before.drawScheduledAt);
    if (economyInput !== undefined) {
      fields.economy = normalizeEconomy(economyInput, { winnerCount, closesAt });
    } else if (winnerChange) {
      const stored = before.economy?.payout?.tiers ?? [];
      const isDefault = !stored.length || (stored.length === 1 && stored[0].fromRank === 1 && stored[0].bps === 10_000);
      if (!isDefault) {
        throw new AppError("Update the payout tiers together with the winner count", 400);
      }
      fields["economy.payout.tiers"] = defaultTiers(winnerCount);
    }
    current.set(fields);
    if (current.currentParticipants && current.rules !== before.rules) {
      throw new AppError("Published rules cannot change while members hold seats", 409);
    }
    if (current.currentParticipants && (requested === "upcoming" ||
        current.registrationOpensAt?.getTime() !== before.registrationOpensAt?.getTime() ||
        (current.registrationClosesAt && current.registrationClosesAt <= new Date() &&
         current.registrationClosesAt.getTime() !== before.registrationClosesAt?.getTime()))) {
      throw new AppError("Registration changes cannot exclude existing participants", 409);
    }
    const state = registrationState(current, { status: requested, registrationOpen }, false);
    const conflict = new AppError("Table or draw changed. Refresh and try again.", 409);
    const updated = await Table.findOneAndUpdate({
      _id: tableId, updatedAt: before.updatedAt, status: before.status,
      currentParticipants: before.currentParticipants,
    }, {
      $set: { ...fields, ...state, financialLockedAt: before.financialLockedAt ?? lockAt(state.status, current.economy) },
      $inc: { configVersion: 1 },
    }, { returnDocument: "after", session, runValidators: true }).orFail(conflict);
    await recordVersion(updated, adminId, Object.keys(input), session);
    if (state.status === "draft") return updated;

    try {
      if (before.status === "draft") {
        await scheduleDraw({ tableId, scheduledAt: updated.drawScheduledAt, actorId: adminId, req, session });
      } else if (updated.drawScheduledAt.getTime() !== before.drawScheduledAt.getTime() ||
          updated.winnerCount !== before.winnerCount) {
        const result = await Draw.updateOne(
          { tableId, status: "scheduled", scheduledAt: before.drawScheduledAt },
          { $set: { scheduledAt: updated.drawScheduledAt, winnerCountSnapshot: updated.winnerCount } },
          { session: session ?? undefined },
        );
        if (!result.matchedCount) throw conflict;
      }
    } catch (error) {
      if (!session) {
        const keys = new Set([...Object.keys({ ...fields, ...state }).map((key) => key.split(".")[0]), "configVersion", "financialLockedAt"]);
        const restore = Object.fromEntries([...keys].map(
          (key) => [key, before[key as keyof typeof before]],
        ));
        await Table.updateOne({ _id: tableId, updatedAt: updated.updatedAt, status: updated.status },
          { $set: restore });
      }
      throw error;
    }
    return updated;
  });

  emitTableUpdate(table);
  await recordAudit({
    actorId: adminId,
    action: `admin.table.${action}`,
    entityType: "table",
    entityId: table._id.toString(),
    metadata: { fields: Object.keys(input) },
    req,
  });

  return toPublicTable(table);
}

export async function getAdminTable(tableId: string) {
  await syncTableRegistrations();
  const table = await Table.findById(tableId);
  if (!table) throw new AppError("Table not found", 404);
  const draws = await Draw.find({ tableId: table._id }).sort({ scheduledAt: -1 });
  const participantCount = await Participant.countDocuments({
    tableId: table._id,
    status: "active",
  });
  return {
    table: { ...toPublicTable(table), cancellationReason: table.cancellationReason,
      cancelledAt: table.cancelledAt?.toISOString() ?? null },
    participantCount,
    draws: draws.map((draw) => ({
      id: draw._id.toString(),
      identifier: draw.identifier,
      status: draw.status,
      scheduledAt: draw.scheduledAt.toISOString(),
      executedAt: draw.executedAt ? draw.executedAt.toISOString() : null,
      publishedAt: draw.publishedAt ? draw.publishedAt.toISOString() : null,
      winnerCount: draw.winnerCountSnapshot,
      seedCommitment: draw.seedCommitment,
      seedReveal: draw.seedReveal || null,
      participantsSnapshotHash: draw.participantsSnapshotHash || null,
      participantsSnapshotCount: draw.participantsSnapshotCount || 0,
    })),
  };
}

export async function deleteDraftTable(req: Request, tableId: string, adminId: string) {
  const table = await Table.findOneAndDelete({ _id: tableId, currentParticipants: 0, status: "draft" });
  if (!table) {
    if (!await Table.exists({ _id: tableId })) throw new AppError("Table not found", 404);
    throw new AppError("Only empty draft tables can be deleted", 409);
  }

  await Draw.deleteMany({ tableId: table._id, status: "scheduled" });

  await recordAudit({
    actorId: adminId,
    action: "admin.table.delete",
    entityType: "table",
    entityId: table._id.toString(),
    req,
  });
}

export async function openRegistration(req: Request, tableId: string, adminId: string) {
  return updateTable(req, tableId, { status: "open", registrationOpen: true }, adminId, "open");
}

export async function closeRegistration(req: Request, tableId: string, adminId: string) {
  return updateTable(req, tableId, { status: "closed", registrationOpen: false }, adminId, "close");
}

export async function cancelTable(req: Request, tableId: string, reason: string, adminId: string) {
  const table = await Table.findById(tableId);
  if (!table) throw new AppError("Table not found", 404);
  const draw = await Draw.findOne({ tableId, status: "scheduled" });
  if (!draw || ["drawing", "completed", "cancelled", "draft"].includes(table.status)) {
    throw new AppError("Only tables with a pending draw can be cancelled", 409);
  }
  await cancelDraw(draw.id, reason, adminId, req);
  await recordAudit({
    actorId: adminId, action: "admin.table.cancel", entityType: "table",
    entityId: tableId, metadata: { reason, drawId: draw.id }, req,
  });
  return toPublicTable(await Table.findById(tableId).orFail());
}

export async function listAdminParticipants(tableId: string, options: {
  page: number; pageSize: number; status?: "active" | "withdrawn"; search?: string;
}) {
  const table = await Table.findById(tableId);
  if (!table) throw new AppError("Table not found", 404);
  const { page, pageSize, status, search } = options;
  const filter: Record<string, unknown> = { tableId };
  if (status) filter.status = status;
  if (search) {
    const term = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.userId = { $in: await User.distinct("_id", { $or: [{ fullName: term }, { email: term }] }) };
  }
  const [items, total] = await Promise.all([
    Participant.find(filter).sort({ joinedAt: -1, _id: -1 }).skip((page - 1) * pageSize).limit(pageSize),
    Participant.countDocuments(filter),
  ]);
  const users = await User.find({ _id: { $in: items.map((item) => item.userId) } }).select("fullName email suspendedAt isActive");
  const names = new Map(users.map((user) => [user.id, user]));
  return {
    table: toPublicTable(table),
    items: items.map((item) => {
      const user = names.get(item.userId.toString());
      return {
        id: item.id, userId: item.userId.toString(), fullName: user?.fullName ?? "Former member",
        email: user?.email ?? "", status: item.status, joinedAt: item.joinedAt.toISOString(),
        canRelease: !!user && (!user.isActive || !!user.suspendedAt) && table.registrationOpen && item.status === "active",
        withdrawnAt: item.withdrawnAt?.toISOString() ?? null,
      };
    }),
    pagination: { page, pageSize, total, pages: Math.ceil(total / pageSize) },
  };
}

// ---------- dashboard ----------

const dayMs = 86_400_000;
type DailyCount = { _id: string; count: number };

function dailyTotals(field: string, start: Date, end: Date): PipelineStage[] {
  return [
    { $match: { [field]: { $gte: start, $lte: end } } },
    { $group: {
      _id: { $dateToString: { date: `$${field}`, format: "%Y-%m-%d", timezone: "UTC" } },
      count: { $sum: 1 },
    } },
  ];
}

export async function getAdminDashboard(role: UserRole) {
  const manager = role === "admin" || role === "super_admin";
  const operations = manager || role === "moderator";
  const now = new Date();
  const start = new Date(now.getTime() - 13 * dayMs);
  start.setUTCHours(0, 0, 0, 0);
  const [
    usersTotal,
    usersActive,
    usersNew,
    tablesTotal,
    tablesOpen,
    tablesCompleted,
    drawsScheduled,
    drawsPublished,
    recentAudits,
    recentRegistrations,
    recentTables,
    registrations,
    joins,
    publications,
    drawsCompleted,
    drawsProcessing,
    upcomingDraws,
    settings,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ isActive: true }),
    User.countDocuments({
      createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
    }),
    Table.countDocuments(),
    Table.countDocuments({ status: { $in: ["open", "almost_full"] } }),
    Table.countDocuments({ status: "completed" }),
    Draw.countDocuments({ status: "scheduled" }),
    Draw.countDocuments({ status: "published" }),
    manager ? AuditLog.find().sort({ createdAt: -1 }).limit(8) : [],
    manager ? User.find().sort({ createdAt: -1 }).limit(5) : [],
    operations ? Table.find().sort({ createdAt: -1 }).limit(5) : [],
    User.aggregate<DailyCount>(dailyTotals("createdAt", start, now)),
    Participant.aggregate<DailyCount>(dailyTotals("joinedAt", start, now)),
    Draw.aggregate<DailyCount>(dailyTotals("publishedAt", start, now)),
    Draw.countDocuments({ status: { $ne: "cancelled" }, executedAt: { $ne: null } }),
    Draw.countDocuments({ status: { $in: ["locked", "processing"] } }),
    operations ? Draw.find({ status: "scheduled" }).sort({ scheduledAt: 1 }).limit(5) : [],
    getPlatformSettings(),
  ]);

  return {
    health: {
      databaseConnected: User.db.readyState === 1,
      uptimeSeconds: Math.floor(process.uptime()),
      maintenanceMode: settings.maintenanceMode,
      checkedAt: now.toISOString(),
    },
    dailyActivity: Array.from({ length: 14 }, (_, i) => {
      const date = new Date(start.getTime() + i * dayMs).toISOString().slice(0, 10);
      const total = (rows: DailyCount[]) => rows.find((r) => r._id === date)?.count ?? 0;
      return { date, registrations: total(registrations), joins: total(joins), published: total(publications) };
    }),
    upcomingDraws: upcomingDraws.map((draw) => ({
      id: draw._id.toString(),
      identifier: draw.identifier,
      scheduledAt: draw.scheduledAt.toISOString(),
    })),
    counts: {
      usersTotal,
      usersActive,
      usersNewLast7Days: usersNew,
      tablesTotal,
      tablesOpen,
      tablesCompleted,
      drawsScheduled,
      drawsProcessing,
      drawsCompleted,
      drawsPublished,
    },
    recentAudits: recentAudits.map((log) => ({
      id: log._id.toString(),
      actorId: log.actorId ? log.actorId.toString() : null,
      action: log.action,
      entityType: log.entityType,
      entityId: log.entityId,
      createdAt: log.createdAt.toISOString(),
      ip: log.ip,
    })),
    recentRegistrations: recentRegistrations.map((user) => ({
      id: user._id.toString(),
      fullName: user.fullName,
      email: user.email,
      createdAt: user.createdAt.toISOString(),
      role: user.role,
    })),
    recentTables: recentTables.map((table) => toPublicTable(table)),
  };
}

// ---------- users ----------

export async function listUsers(options: {
  search?: string;
  page?: number;
  pageSize?: number;
  role?: UserRole;
  status?: "active" | "suspended";
  verification?: "verified" | "unverified";
}) {
  const page = Math.max(1, options.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, options.pageSize ?? 20));
  const filter: Record<string, unknown> = {};
  if (options.role) filter.role = options.role;
  if (options.status) filter.isActive = options.status === "active";
  if (options.verification) filter.emailVerified = options.verification === "verified";
  if (options.search) {
    const term = options.search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.$or = [
      { email: { $regex: term, $options: "i" } },
      { fullName: { $regex: term, $options: "i" } },
      { username: { $regex: term, $options: "i" } },
    ];
  }

  const [items, total] = await Promise.all([
    User.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize),
    User.countDocuments(filter),
  ]);

  return {
    items: items.map((user) => ({
      id: user._id.toString(),
      fullName: user.fullName,
      email: user.email,
      username: user.username ?? null,
      role: user.role,
      emailVerified: user.emailVerified,
      isActive: user.isActive,
      createdAt: user.createdAt.toISOString(),
      lastLoginAt: user.lastLoginAt ? user.lastLoginAt.toISOString() : null,
    })),
    pagination: {
      page,
      pageSize,
      total,
      pages: Math.ceil(total / pageSize),
    },
  };
}

export async function getUserDetail(
  id: string,
  { participationPage = 1, winsPage = 1 }: { participationPage?: number; winsPage?: number } = {},
) {
  const user = await User.findById(id);
  if (!user) throw new AppError("User not found", 404);

  const pageSize = 30;
  const resultFilter = { userId: id, publishedAt: { $ne: null } };
  const [participations, wins, participationCount, winCount, auditHistory] = await Promise.all([
    Participant.find({ userId: id }).sort({ joinedAt: -1, _id: -1 })
      .skip((participationPage - 1) * pageSize).limit(pageSize),
    DrawResult.find(resultFilter).sort({ publishedAt: -1, _id: -1 })
      .skip((winsPage - 1) * pageSize).limit(pageSize),
    Participant.countDocuments({ userId: id }),
    DrawResult.countDocuments(resultFilter),
    listAuditLogs({ userId: user._id.toString(), pageSize: 10 }),
  ]);
  const pagination = (page: number, total: number) => ({
    page, pageSize, total, pages: Math.ceil(total / pageSize),
  });
  const tableIds = [...new Set([...participations, ...wins].map((p) => p.tableId.toString()))];
  const tables = await Table.find({ _id: { $in: tableIds } });
  const tableById = new Map(tables.map((t) => [t._id.toString(), t]));

  const winDrawIds = [...new Set(wins.map((w) => w.drawId.toString()))];
  const winDraws = await Draw.find({ _id: { $in: winDrawIds } });
  const winDrawById = new Map(winDraws.map((d) => [d._id.toString(), d]));

  return {
    auditHistory,
    participationPagination: pagination(participationPage, participationCount),
    winsPagination: pagination(winsPage, winCount),
    user: {
      id: user._id.toString(),
      fullName: user.fullName,
      username: user.username ?? null,
      email: user.email,
      mobileNumber: user.mobileNumber,
      role: user.role,
      emailVerified: user.emailVerified,
      isActive: user.isActive,
      suspendedAt: user.suspendedAt ? user.suspendedAt.toISOString() : null,
      suspensionReason: user.suspensionReason,
      createdAt: user.createdAt.toISOString(),
      lastLoginAt: user.lastLoginAt ? user.lastLoginAt.toISOString() : null,
      lastLoginIp: user.lastLoginIp,
      avatarColor: user.avatarColor,
    },
    participations: participations.map((p) => ({
      id: p._id.toString(),
      tableId: p.tableId.toString(),
      tableName: tableById.get(p.tableId.toString())?.name ?? "Table",
      status: p.status,
      joinedAt: p.joinedAt.toISOString(),
    })),
    wins: wins.map((w) => ({
      id: w._id.toString(),
      drawId: w.drawId.toString(),
      drawIdentifier: winDrawById.get(w.drawId.toString())?.identifier ?? "DRAW",
      placement: w.placement,
      tableName: tableById.get(w.tableId.toString())?.name ?? "Table",
      publishedAt: w.publishedAt.toISOString(),
    })),
  };
}

export async function updateUserStatus(
  req: Request,
  userId: string,
  input: { isActive?: boolean; suspensionReason?: string; role?: UserRole },
) {
  if (!req.user) throw new AppError("Authentication required", 401);
  const user = await User.findById(userId);
  if (!user) throw new AppError("User not found", 404);

  assertUserChange(req.user, { id: user._id.toString(), role: user.role }, input.role);
  if (input.role && input.role !== "user" && !user.emailVerified) {
    throw new AppError("Verify this account before assigning staff privileges", 409);
  }
  const changes = input.role ? { role: input.role } : {
    isActive: input.isActive,
    suspendedAt: input.isActive ? null : new Date(),
    suspensionReason: input.isActive ? "" : input.suspensionReason,
  };

  const actorId = req.user.id;
  // Use the shared deployment-aware transaction helper. On standalone MongoDB
  // revoke before promotion so an old session never acquires staff privileges.
  return withTableTransaction(async (session) => {
    if (input.isActive === false || (input.role && input.role !== user.role)) {
      await Session.updateMany(
        { userId: user._id, revokedAt: null },
        { $set: { revokedAt: new Date() } },
        { session: session ?? undefined },
      );
    }
    // Match the authorized state again at write time in case a concurrent
    // change promoted or suspended this account.
    const updated = await User.findOneAndUpdate(
      { _id: user._id, role: user.role, isActive: user.isActive, emailVerified: user.emailVerified },
      { $set: changes },
      { returnDocument: "after", runValidators: true, session },
    );
    if (!updated) throw new AppError("This account changed. Refresh and try again.", 409);
    await new AuditLog({
      actorId,
      action: input.role ? "admin.user.role" : updated.isActive ? "admin.user.activate" : "admin.user.suspend",
      entityType: "user",
      entityId: user._id.toString(),
      metadata: {
        before: { role: user.role, isActive: user.isActive },
        after: { role: updated.role, isActive: updated.isActive },
        ...(input.suspensionReason ? { reason: input.suspensionReason } : {}),
      },
      ip: req.ip?.slice(0, 80),
      userAgent: req.get("user-agent")?.slice(0, 400),
    }).save({ session });
    return updated;
  });
}

// ---------- audit logs ----------

export async function listAuditLogs(options: {
  page?: number;
  pageSize?: number;
  action?: string;
  entityType?: string;
  actorId?: string;
  entityId?: string;
  userId?: string;
  from?: string;
  to?: string;
}) {
  const page = Math.max(1, options.page ?? 1);
  const pageSize = Math.min(200, Math.max(1, options.pageSize ?? 50));
  const filter: Record<string, unknown> = {};
  if (options.action) filter.action = options.action;
  if (options.entityType) filter.entityType = options.entityType;
  if (options.actorId) filter.actorId = options.actorId;
  if (options.entityId) filter.entityId = options.entityId;
  if (options.userId) {
    filter.$or = [
      { actorId: options.userId },
      { entityType: "user", entityId: options.userId.toLowerCase() },
    ];
  }
  if (options.from || options.to) {
    filter.createdAt = {
      ...(options.from ? { $gte: new Date(options.from) } : {}),
      ...(options.to ? { $lt: new Date(Date.parse(options.to) + dayMs) } : {}),
    };
  }

  const [items, total] = await Promise.all([
    AuditLog.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize),
    AuditLog.countDocuments(filter),
  ]);

  return {
    items: items.map((log) => ({
      id: log._id.toString(),
      actorId: log.actorId ? log.actorId.toString() : null,
      action: log.action,
      entityType: log.entityType,
      entityId: log.entityId,
      ip: log.ip,
      userAgent: log.userAgent,
      metadata: log.metadata,
      createdAt: log.createdAt.toISOString(),
    })),
    pagination: {
      page,
      pageSize,
      total,
      pages: Math.ceil(total / pageSize),
    },
  };
}

// ---------- security and settings ----------

export async function getSecurityOverview() {
  const since = new Date(Date.now() - dayMs);
  const [settings, activeSessions, suspendedUsers, unverifiedUsers, failedLogins, events] =
    await Promise.all([
      getPlatformSettings(),
      Session.countDocuments({ revokedAt: null, expiresAt: { $gt: new Date() } }),
      User.countDocuments({ isActive: false }),
      User.countDocuments({ emailVerified: false }),
      AuditLog.countDocuments({ action: "auth.login_failed", createdAt: { $gte: since } }),
      AuditLog.find({ action: /^(auth\.|admin\.user\.|admin\.settings\.)/ })
        .select("action createdAt actorId entityId entityType").sort({ createdAt: -1 }).limit(12),
    ]);
  return {
    activeSessions, suspendedUsers, unverifiedUsers, failedLogins,
    requireVerifiedStaff: settings.requireVerifiedStaff,
    requireEmailVerification: settings.requireEmailVerification,
    events: events.map((event) => ({
      id: event._id.toString(),
      action: event.action,
      createdAt: event.createdAt.toISOString(),
      actorId: event.actorId?.toString() ?? null,
      entityId: event.entityId,
      entityType: event.entityType,
    })),
  };
}

export async function saveAdminSettings(req: Request, input: SettingsUpdate) {
  if (req.user?.role !== "super_admin") throw new AppError("Super admin required", 403);
  if (input.requireVerifiedStaff && !req.user.emailVerified) {
    throw new AppError("Verify your own email before enforcing staff verification", 409);
  }
  const current = await getPlatformSettings();
  const allowed = input.jurisdictionsAllowed ?? current.jurisdictionsAllowed;
  const blocked = input.jurisdictionsBlocked ?? current.jurisdictionsBlocked;
  if (allowed.some((code) => blocked.includes(code))) {
    throw new AppError("A jurisdiction cannot be both allowed and blocked", 400);
  }
  const actorId = req.user.id;
  await withTableTransaction(async (session) => {
    const result = await PlatformSettings.updateOne(
      { _id: current._id, updatedAt: current.updatedAt },
      { $set: input },
      { runValidators: true, session: session ?? undefined },
    );
    if (!result.matchedCount) throw new AppError("Settings changed. Refresh and try again.", 409);
    await new AuditLog({
      actorId,
      action: "admin.settings.update",
      entityType: "settings",
      entityId: current._id.toString(),
      metadata: { fields: Object.keys(input) },
      ip: req.ip?.slice(0, 80),
      userAgent: req.get("user-agent")?.slice(0, 400),
    }).save({ session });
  });
}

// ---------- notifications (broadcast / announcements) ----------

export async function broadcastNotification(
  req: Request,
  input: { title: string; body: string; href?: string },
  adminId: string,
) {
  const sent = await broadcast(input.title, input.body, input.href);

  await recordAudit({
    actorId: adminId,
    action: "admin.notification.broadcast",
    entityType: "notification",
    metadata: { recipients: sent, title: input.title },
    req,
  });

  return { sent };
}
