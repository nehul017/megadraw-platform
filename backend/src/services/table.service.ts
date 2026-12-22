import { randomUUID } from "node:crypto";
import { Types, type ClientSession } from "mongoose";
import type { Request } from "express";
import { isProduction } from "../config/env";
import { Bid } from "../models/bid.model";
import { PrizeAllocation } from "../models/prize-allocation.model";
import { INTERNAL_ASSET, INTERNAL_DECIMALS } from "../models/wallet-account.model";
import { formatMinor, fromDecimal128, toDecimal128, toMinor } from "../utils/money";
import { reserveBid, validateBidAmount } from "./bid.service";
import { post, userAccount } from "./ledger.service";
import { releaseEntry, serializeAllocation } from "./payout.service";
import { transactionsSupported, withTableTransaction } from "./transaction";
import { tableEconomyStats } from "./table-stats";
export { tableEconomyStats };
import { Draw } from "../models/draw.model";
import { DrawResult } from "../models/draw-result.model";
import { Participant } from "../models/participant.model";
import { Table, occupancyStatus, type TableDocument, type TableStatus } from "../models/table.model";
import { MemberPreference } from "../models/member-preference.model";
import { PlatformSettings } from "../models/platform-settings.model";
import { notify, notifySeatRelease } from "./notify.service";
import { User } from "../models/user.model";
import { AppError } from "../utils/app-error";
import { recordAudit } from "./audit.service";
import { toPublicDraw, toPublicTable, toPublicWinner } from "./table.serializer";
import { emitTableEvent } from "../sockets/emit";

const PUBLIC_STATUSES: TableStatus[] = [
  "upcoming",
  "open",
  "almost_full",
  "full",
  "closed",
  "drawing",
  "completed",
];

// Unlisted tables are accessible by direct link only. Drafts and cancelled
// tables are never public, even when the caller supplies their exact slug.
const visibleByLink = { status: { $in: PUBLIC_STATUSES }, participationMode: "free" } as const;
const discoverable = { ...visibleByLink, visibility: "public" } as const;
const activeStatuses: TableStatus[] = ["open", "almost_full", "full"];

export function emitTableUpdate(table: TableDocument, event = "table:updated") {
  emitTableEvent(table._id.toString(), event, {
    tableId: table._id.toString(),
    currentParticipants: table.currentParticipants,
    maxParticipants: table.maxParticipants,
    registrationOpen: table.registrationOpen,
    status: table.status,
  });
}

// Safe to run from a timer and on demand. A concurrent manual close, edit or
// draw wins over an out-of-date candidate, including across multiple workers.
export async function syncTableRegistrations(now = new Date(), slug?: string) {
  const due = Table.find({
    ...(slug ? { slug } : {}),
    status: { $in: ["upcoming", ...activeStatuses] },
    $or: [
      { drawScheduledAt: { $lte: now } },
      { registrationClosesAt: { $lte: now } },
      { status: "upcoming", registrationOpensAt: { $lte: now }, participationMode: "free" },
      { status: { $in: activeStatuses }, registrationOpensAt: { $gt: now } },
    ],
  }).cursor();

  for await (const table of due) {
    const closed = table.drawScheduledAt <= now ||
      (table.registrationClosesAt && table.registrationClosesAt <= now);
    const upcoming = table.registrationOpensAt && table.registrationOpensAt > now;
    const status = closed ? "closed" : upcoming ? "upcoming"
      : occupancyStatus(table.currentParticipants, table.maxParticipants);
    const changed = await Table.findOneAndUpdate(
      { _id: table._id, status: table.status, updatedAt: table.updatedAt,
        currentParticipants: table.currentParticipants },
      { $set: { status, registrationOpen: !closed && !upcoming } },
      { returnDocument: "after" },
    );
    if (!changed) continue;
    emitTableUpdate(changed);
    await recordAudit({
      action: `table.registration.${status}`, entityType: "table", entityId: table.id,
      metadata: { previous: table.status, scheduled: true },
    });
  }
}

interface ListOptions {
  status?: TableStatus;
  search?: string;
  page?: number;
  pageSize?: number;
  sort?: "soonest" | "newest" | "capacity";
  featured?: boolean;
  available?: boolean;
  minCapacity?: number;
  maxCapacity?: number;
}

export async function listPublicTables(options: ListOptions = {}) {
  return listTablesByScope(options, false);
}

export async function listAdminTables(options: ListOptions = {}) {
  return listTablesByScope(options, true);
}

async function listTablesByScope(options: ListOptions, admin: boolean) {
  await syncTableRegistrations();
  const page = Math.max(1, options.page ?? 1);
  const pageSize = Math.min(48, Math.max(1, options.pageSize ?? 12));
  const filter: Record<string, unknown> = admin ? {} : { $and: [discoverable] };
  if (options.status) filter.status = options.status;
  if (options.featured !== undefined) filter.featured = options.featured;
  if (options.available) {
    filter.registrationOpen = true;
    filter.$expr = { $and: [
      { $in: ["$status", ["open", "almost_full"]] },
      { $lt: ["$currentParticipants", "$maxParticipants"] },
    ] };
  }
  if (options.minCapacity || options.maxCapacity) {
    filter.maxParticipants = { $gte: options.minCapacity ?? 2, $lte: options.maxCapacity ?? 10000 };
  }
  if (options.search) {
    const term = options.search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.$or = [
      { name: { $regex: term, $options: "i" } },
      { summary: { $regex: term, $options: "i" } },
      { slug: { $regex: term, $options: "i" } },
    ];
  }

  const sortSpec: Record<string, 1 | -1> =
    options.sort === "newest"
      ? { createdAt: -1 }
      : options.sort === "capacity"
        ? { maxParticipants: -1 }
        : { drawScheduledAt: 1 };

  const [items, total] = await Promise.all([
    Table.find(filter)
      .sort({ ...sortSpec, _id: 1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize),
    Table.countDocuments(filter),
  ]);

  return {
    items: items.map(toPublicTable),
    pagination: {
      page,
      pageSize,
      total,
      pages: Math.ceil(total / pageSize),
    },
  };
}

export async function getPublicTable(slug: string, userId?: string) {
  await syncTableRegistrations(new Date(), slug);
  const table = await Table.findOne({ slug, ...visibleByLink });
  if (!table) throw new AppError("Table not found", 404);

  const [latestDraw, publishedDraws, participantCount, isJoined] = await Promise.all([
    Draw.findOne({ tableId: table._id, status: { $in: ["scheduled", "locked", "processing"] } }).sort({
      scheduledAt: 1,
    }),
    Draw.find({ tableId: table._id, status: "published" }).sort({ publishedAt: -1 }).limit(3),
    Participant.countDocuments({ tableId: table._id, status: "active" }),
    userId
      ? Participant.exists({ tableId: table._id, userId, status: "active" })
      : Promise.resolve(null),
  ]);

  const drawIds = publishedDraws.map((d) => d._id);
  const results = drawIds.length
    ? await DrawResult.find({ drawId: { $in: drawIds } }).sort({ placement: 1 })
    : [];

  const resultsByDraw = new Map<string, typeof results>();
  for (const result of results) {
    const key = result.drawId.toString();
    const list = resultsByDraw.get(key) ?? [];
    list.push(result);
    resultsByDraw.set(key, list);
  }

  const [economyStats, membership, allocations] = await Promise.all([
    tableEconomyStats(table._id),
    userId && isJoined ? memberStake(table._id, userId) : Promise.resolve(null),
    drawIds.length ? PrizeAllocation.find({ drawId: { $in: drawIds } }).sort({ winnerNumber: 1 }).limit(500) : Promise.resolve([]),
  ]);

  return {
    table: toPublicTable(table),
    economyStats,
    membership,
    allocations: allocations.map((a) => serializeAllocation(a)),
    latestDraw: latestDraw ? toPublicDraw(latestDraw, table.name) : null,
    recentDraws: publishedDraws.map((d) => ({
      draw: toPublicDraw(d, table.name),
      winners: (resultsByDraw.get(d._id.toString()) ?? []).map((r) =>
        toPublicWinner(r, { tableName: table.name, drawIdentifier: d.identifier }),
      ),
    })),
    participantCount,
    isJoined: Boolean(isJoined),
  };
}

async function memberStake(tableId: Types.ObjectId, userId: string) {
  const member = await Participant.findOne({ tableId, userId, status: "active" });
  if (!member) return null;
  const [bids, ahead] = await Promise.all([
    Bid.find({ participantId: member._id, entrySequence: member.entrySequence ?? 0, reserveTxId: { $ne: null } })
      .sort({ sequence: 1 }),
    // Same ordering as listTableParticipants, so the seat matches the public seat list.
    Participant.countDocuments({
      tableId, status: "active",
      $or: [{ joinedAt: { $lt: member.joinedAt } }, { joinedAt: member.joinedAt, _id: { $lt: member._id } }],
    }),
  ]);
  return {
    seatNumber: ahead + 1,
    joinedAt: member.joinedAt.toISOString(),
    joiningFee: formatMinor(member.joiningFeeTxId ? fromDecimal128(member.joiningFee) : 0n, INTERNAL_DECIMALS),
    bids: bids.map((bid) => ({ id: String(bid._id), reference: bid.reference, amount: formatMinor(fromDecimal128(bid.amount), INTERNAL_DECIMALS), status: bid.status })),
  };
}

export async function listTableParticipants(slug: string, limit = 60) {
  const table = await Table.findOne({ slug, ...visibleByLink });
  if (!table) throw new AppError("Table not found", 404);

  const participants = await Participant.find({
    tableId: table._id,
    status: "active",
  })
    .sort({ joinedAt: 1, _id: 1 })
    .limit(Math.min(limit, 200));
  const users = await User.find({ _id: { $in: participants.map((p) => p.userId) } }).select("fullName avatarColor");
  const userById = new Map(users.map((u) => [u._id.toString(), u]));

  const bidders = new Set((await Bid.distinct("participantId", {
    tableId: table._id, status: { $in: ["reserved", "captured"] }, reserveTxId: { $ne: null },
  })).map(String));
  return participants.map((participant, index) => {
    const user = userById.get(participant.userId.toString());
    return {
      id: participant._id.toString(),
      seatNumber: index + 1,
      displayInitial: (user?.fullName ?? "P").trim().charAt(0).toUpperCase(),
      avatarColor: user?.avatarColor ?? "slate",
      joinedAt: participant.joinedAt.toISOString(),
      hasBid: bidders.has(participant._id.toString()),
    };
  });
}

async function publicTableIds() {
  return (await Table.find(discoverable).select("_id").lean()).map(({ _id }) => _id);
}

export async function listRecentWinners(limit = 8) {
  const tableIds = await publicTableIds();
  // The DrawResult model restricts reads to published draws.
  const results = await DrawResult.find({ tableId: { $in: tableIds } })
    .sort({ publishedAt: -1 })
    .limit(Math.min(limit, 48));

  if (results.length === 0) return [];

  const [draws, tables] = await Promise.all([
    Draw.find({ _id: { $in: results.map((r) => r.drawId) } }),
    Table.find({ _id: { $in: results.map((r) => r.tableId) } }),
  ]);
  const drawById = new Map(draws.map((d) => [d._id.toString(), d]));
  const tableById = new Map(tables.map((t) => [t._id.toString(), t]));

  return results.map((result) =>
    toPublicWinner(result, {
      tableName: tableById.get(result.tableId.toString())?.name ?? "Table",
      drawIdentifier: drawById.get(result.drawId.toString())?.identifier ?? "DRAW",
    }),
  );
}

export async function getPlatformStats() {
  await syncTableRegistrations();
  const tableIds = await publicTableIds();
  const [
    registeredUsers,
    activeTables,
    completedDraws,
    totalWinners,
  ] = await Promise.all([
    User.countDocuments({ isActive: true }),
    Table.countDocuments({ ...discoverable, status: { $in: activeStatuses } }),
    Draw.countDocuments({ status: "published", tableId: { $in: tableIds } }),
    DrawResult.countDocuments({ tableId: { $in: tableIds } }),
  ]);

  return {
    registeredUsers,
    activeTables,
    completedDraws,
    totalWinners,
    isSample: false as const,
  };
}

export { transactionsSupported, withTableTransaction };

async function checkEligibility(userId: string, session: ClientSession | null) {
  const user = await User.findById(userId).session(session);
  if (!user?.isActive || user.suspendedAt) throw new AppError("Account unavailable", 403);
  const settings = await PlatformSettings.findOne({ key: "singleton" }).session(session);
  if (settings?.maintenanceMode) throw new AppError("Registration is paused for maintenance", 503);
  if ((settings?.requireEmailVerification ?? true) && !user.emailVerified) {
    throw new AppError("Verify your email before joining a table", 403);
  }
  if (user.role !== "user") throw new AppError("Staff accounts cannot enter draws", 403);
  if (!user.ageConfirmed || (user.confirmedMinAge ?? 18) < (settings?.minAge ?? 18)) {
    throw new AppError("Confirm the minimum participation age before joining", 403);
  }
  const area = user.jurisdiction?.toUpperCase();
  const allowed = settings?.jurisdictionsAllowed ?? [];
  const blocked = settings?.jurisdictionsBlocked ?? [];
  if ((allowed.length && !allowed.includes(area)) || blocked.includes(area)) {
    throw new AppError("Participation is unavailable in your region", 403);
  }
  if (await MemberPreference.findOne({ userId, pausedUntil: { $gt: new Date() } }).session(session)) {
    throw new AppError("Your participation break is still active", 403);
  }
}

function registrationWindow(now = new Date()) {
  return {
    registrationOpen: true,
    participationMode: "free" as const,
    drawScheduledAt: { $gt: now },
    $and: [
      { $or: [{ registrationOpensAt: null }, { registrationOpensAt: { $lte: now } }] },
      { $or: [{ registrationClosesAt: null }, { registrationClosesAt: { $gt: now } }] },
    ],
  };
}

// Both fields change in the same MongoDB write; a stale "almost_full"
// update can never overwrite another request's "full" or a manual close.
function adjustOccupancy(delta: 1 | -1) {
  return [
    { $set: { currentParticipants: { $add: ["$currentParticipants", delta] } } },
    { $set: { status: { $switch: {
      branches: [
        { case: { $not: [{ $in: ["$status", activeStatuses] }] }, then: "$status" },
        { case: { $gte: ["$currentParticipants", "$maxParticipants"] }, then: "full" },
        { case: { $gte: [{ $multiply: ["$currentParticipants", 100] }, { $multiply: ["$maxParticipants", 85] }] }, then: "almost_full" },
      ],
      default: "open",
    } } } },
  ];
}

interface JoinOptions { bidAmount?: string; idempotencyKey?: string }

export async function joinTable(req: Request, slug: string, userId: string, options: JoinOptions = {}) {
  await syncTableRegistrations(new Date(), slug);
  const preview = await Table.findOne({ slug, ...visibleByLink }).select("economy");
  if (!preview) throw new AppError("Table not found", 404);
  const fee = fromDecimal128(preview.economy?.joiningFee);
  const bid = options.bidAmount ? toMinor(options.bidAmount, INTERNAL_DECIMALS) : 0n;
  const charged = fee > 0n || bid > 0n;
  const joinKey = options.idempotencyKey ?? randomUUID();
  if (options.idempotencyKey && await Participant.exists({ tableId: preview._id, userId, status: "active", joinKey })) {
    return toPublicTable(await Table.findById(preview._id).orFail());
  }
  if (charged) {
    if (isProduction && !await transactionsSupported()) {
      throw new AppError("Credit reservations require a replica-set database", 503);
    }
    // Create the wallet outside any transaction; a racing upsert would abort it.
    const account = await userAccount(userId, "internal", INTERNAL_ASSET);
    if (fromDecimal128(account.available) < fee + bid) {
      throw new AppError("Insufficient demo credits for the joining fee and bid", 409);
    }
  }
  const table = await withTableTransaction(async (session) => {
    const target = await Table.findOne({ slug, ...visibleByLink }).session(session);
    if (!target) throw new AppError("Table not found", 404);
    await checkEligibility(userId, session);
    if (fromDecimal128(target.economy?.joiningFee) !== fee) throw new AppError("The joining fee changed. Review and retry.", 409);
    if (bid > 0n) validateBidAmount(target, bid);
    const key = { tableId: target._id, userId };
    const duplicate = new AppError("You have already joined this table", 409);
    if (await Participant.exists({ ...key, status: "active" }).session(session)) throw duplicate;
    // Draw eligibility uses the same timestamp that passed the cutoff check.
    const joinedAt = new Date();
    const reserved = await Table.findOneAndUpdate({
      _id: target._id, ...registrationWindow(joinedAt), status: { $in: ["open", "almost_full"] },
      $expr: { $lt: ["$currentParticipants", "$maxParticipants"] },
    }, adjustOccupancy(1), { returnDocument: "after", updatePipeline: true, session });
    if (!reserved) throw new AppError("This table is full or registration has closed", 409);

    const restoreSeat = async () => {
      const restored = await Table.findOneAndUpdate(
        { _id: target._id, currentParticipants: { $gt: 0 } },
        adjustOccupancy(-1), { returnDocument: "after", updatePipeline: true },
      );
      if (restored) emitTableUpdate(restored);
    };
    let member;
    try {
      // Reuse the one row per user/table. Racing an active row fails the
      // unique index instead of renewing a membership or taking two seats.
      member = await Participant.findOneAndUpdate({ ...key, status: "withdrawn" }, {
        $set: { status: "active", joinedAt, withdrawnAt: null, joinKey, joiningFee: toDecimal128(fee),
          joiningFeeTxId: null, bidCount: 0 },
        $inc: { entrySequence: 1 },
      }, { upsert: true, returnDocument: "after", session: session ?? undefined }).orFail();
    } catch (error) {
      if (!session) await restoreSeat();
      if (error && typeof error === "object" && "code" in error && error.code === 11000) throw duplicate;
      throw error;
    }
    if (charged) {
      try {
        if (fee > 0n) {
          const account = await userAccount(userId, "internal", INTERNAL_ASSET, session);
          const tx = await post({
            type: "JOIN_FEE_RESERVE", idempotencyKey: `JOIN_FEE_RESERVE:${member._id}:${member.entrySequence}`,
            session, tableId: target._id, participantId: member._id, memo: `Joining fee for ${target.name}`,
            postings: [
              { accountId: account._id, bucket: "available", amount: -fee },
              { accountId: account._id, bucket: "reserved", amount: fee },
            ],
          });
          member = await Participant.findOneAndUpdate({ _id: member._id },
            { $set: { joiningFeeTxId: tx._id } }, { returnDocument: "after", session: session ?? undefined }).orFail();
        }
        if (bid > 0n) {
          await reserveBid({ table: target, participant: member, amount: bid, idempotencyKey: `BID:${userId}:${joinKey}:join`, session });
        }
      } catch (error) {
        if (!session) {
          await releaseEntry(member, "refund").catch(() => console.error("Join compensation pending"));
          await Participant.updateOne({ _id: member._id, status: "active" }, { $set: { status: "withdrawn", withdrawnAt: new Date() } });
          await restoreSeat();
        }
        throw error;
      }
    }
    return reserved;
  });
  emitTableUpdate(table, "table:participant_joined");
  await recordAudit({ actorId: userId, action: "table.join", entityType: "table", entityId: table.id, req });
  await notify(userId, "table", "Table joined", `You joined ${table.name}.`, `/tables/${slug}`)
    .catch((error: unknown) => console.error("Could not send table notification", error));
  return toPublicTable(table);
}

type StaffRelease = { actorId: string; reason: string; participantId: string };

export async function releaseSuspendedSeat(req: Request, tableId: string, release: StaffRelease) {
  const seat = await Participant.findOne({ _id: release.participantId, tableId, status: "active" });
  const table = await Table.findById(tableId).select("slug");
  if (!seat || !table) throw new AppError("Active seat not found", 404);
  return leaveTable(req, table.slug, String(seat.userId), release);
}

export async function leaveTable(req: Request, slug: string, userId: string, release?: StaffRelease) {
  await syncTableRegistrations(new Date(), slug);
  const { table, audited, member: released } = await withTableTransaction(async (session) => {
    const target = await Table.findOne({ slug, ...visibleByLink }).session(session);
    if (!target) throw new AppError("Table not found", 404);
    const closed = new AppError("You can no longer leave this table", 409);
    if (!target.registrationOpen || !activeStatuses.includes(target.status)) throw closed;
    // Staff cannot curate the draw pool or remove an eligible participant.
    if (release && !await User.exists({
      _id: userId, $or: [{ suspendedAt: { $ne: null } }, { isActive: false }],
    }).session(session)) throw new AppError("Only suspended accounts can have a seat released", 409);
    const withdrawnAt = new Date();
    const member = await Participant.findOneAndUpdate(
      { tableId: target._id, userId, status: "active", ...(release && { _id: release.participantId }) },
      { $set: { status: "withdrawn", withdrawnAt } }, { session },
    );
    if (!member) throw new AppError("You are not a participant on this table", 404);
    try {
      const updated = await Table.findOneAndUpdate({
        _id: target._id, ...registrationWindow(), status: { $in: activeStatuses },
        currentParticipants: { $gt: 0 },
      }, adjustOccupancy(-1), { returnDocument: "after", updatePipeline: true, session });
      if (!updated) throw closed;
      if (session) {
        await releaseEntry(member, "leave", session);
        await recordAudit(audit(updated.id), session);
      }
      return { table: updated, audited: !!session, member };
    } catch (error) {
      if (!session) {
        await Participant.updateOne({ _id: member._id, status: "withdrawn", withdrawnAt },
          { $set: { status: "active", withdrawnAt: null } });
      }
      throw error;
    }
  });
  function audit(id: string) {
    return {
      actorId: release?.actorId ?? userId, action: release ? "table.seat.released" : "table.leave",
      entityType: "table", entityId: id, req,
      metadata: release ? { userId, participantId: release.participantId, reason: release.reason } : {},
    };
  }
  // Standalone servers release after the seat change; keys make a retry safe.
  if (!audited) await releaseEntry(released, "leave");
  emitTableUpdate(table, "table:participant_left");
  if (!audited) await recordAudit(audit(table.id));
  if (release) await notifySeatRelease(userId, table.name)
    .catch(() => console.error("Could not send seat release notification"));
  return toPublicTable(table);
}

export async function getDashboard(userId: string) {
  const joinedIds = await Participant.distinct("tableId", { userId, status: "active" });
  const [joinedTables, availableTables, results] = await Promise.all([
    Table.find({
      _id: { $in: joinedIds },
      status: { $nin: ["completed", "cancelled", "draft"] },
      participationMode: "free",
    }).sort({ drawScheduledAt: 1 }),
    Table.find({
      status: { $in: ["open", "almost_full"] },
      ...registrationWindow(),
      visibility: "public",
      _id: { $nin: joinedIds },
    })
      .sort({ drawScheduledAt: 1 })
      .limit(3),
    getMyResults(userId),
  ]);
  const tableNames = new Map(joinedTables.map((table) => [table._id.toString(), table.name]));
  const upcoming = {
    tableId: { $in: joinedTables.map((table) => table._id) },
    status: { $in: ["scheduled", "locked", "processing"] as const },
  };
  const [upcomingDraws, upcomingCount] = await Promise.all([
    Draw.find(upcoming).sort({ scheduledAt: 1 }).limit(5),
    Draw.countDocuments(upcoming),
  ]);
  const wins = results.filter((item) => item.placement !== null);

  return {
    joinedTables: joinedTables.slice(0, 4).map(toPublicTable),
    availableTables: availableTables.map(toPublicTable),
    upcomingDraws: upcomingDraws.map((draw) =>
      toPublicDraw(draw, tableNames.get(draw.tableId.toString()) ?? "Table"),
    ),
    recentResults: results.slice(0, 5),
    myWins: wins.slice(0, 5),
    stats: {
      tablesJoined: joinedTables.length,
      wins: wins.length,
      upcomingDraws: upcomingCount,
      completedDraws: results.length,
    },
  };
}

export async function getMyParticipation(userId: string, options: { status?: "active" | "withdrawn" } = {}) {
  const objectId = new Types.ObjectId(userId);
  const filter: Record<string, unknown> = { userId: objectId };
  if (options.status) filter.status = options.status;
  const participations = await Participant.find(filter).sort({ joinedAt: -1 });
  const tableIds = [...new Set(participations.map((p) => p.tableId.toString()))];
  const tables = await Table.find({ _id: { $in: tableIds } });
  const tableById = new Map(tables.map((t) => [t._id.toString(), t]));

  return participations.flatMap((p) => {
    const table = tableById.get(p.tableId.toString());
    return [{
      id: p._id.toString(),
      status: p.status,
      joinedAt: p.joinedAt.toISOString(),
      table: table ? toPublicTable(table) : null,
    }];
  });
}

export async function getMyResults(userId: string) {
  const objectId = new Types.ObjectId(userId);
  const wins = await DrawResult.find({ userId: objectId })
    .select("drawId placement");
  const placements = new Map(wins.map((win) => [win.drawId.toString(), win.placement]));
  // Current membership is not proof of entry. Only the frozen roster (or an
  // older recorded placement) can establish participation in a published draw.
  const draws = await Draw.find({
    status: "published",
    publishedAt: { $ne: null },
    // Development tables accept real memberships. Count verified demo
    // outcomes, never the legacy catalog's illustrative placements.
    $and: [{ $or: [{ isSample: { $ne: true } }, { verifiedAt: { $ne: null }, "frozen.entries.userId": objectId }] }],
    $or: [
      { "frozen.entries.userId": objectId },
      { _id: { $in: wins.map((win) => win.drawId) } },
    ],
  }).select("identifier tableId publishedAt verifiedAt participantsSnapshotHash")
    .sort({ publishedAt: -1, _id: -1 });
  const tables = await Table.find({ _id: { $in: draws.map((draw) => draw.tableId) } })
    .select("name");
  const tableById = new Map(tables.map((t) => [t._id.toString(), t]));

  return draws.flatMap((draw) => {
    const id = draw._id.toString();
    const table = tableById.get(draw.tableId.toString());
    if (!draw.publishedAt) return [];
    return [{
      id,
      tableName: table?.name ?? "Archived table",
      drawIdentifier: draw.identifier,
      publishedAt: draw.publishedAt.toISOString(),
      verifiedAt: draw.verifiedAt?.toISOString() ?? null,
      placement: placements.get(id) ?? null,
      snapshotHash: draw.participantsSnapshotHash,
    }];
  });
}
