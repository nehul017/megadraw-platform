import { randomBytes, randomUUID } from "node:crypto";
import type { Request } from "express";
import { Types, type ClientSession, type QueryFilter } from "mongoose";
import { Draw, type DrawDocument } from "../models/draw.model";
import { DrawResult } from "../models/draw-result.model";
import { AuditLog } from "../models/audit-log.model";
import { MemberPreference } from "../models/member-preference.model";
import { Participant } from "../models/participant.model";
import { PlatformSettings } from "../models/platform-settings.model";
import { Table, type TableDocument } from "../models/table.model";
import { User } from "../models/user.model";
import { emitDrawEvent, emitTableEvent } from "../sockets/emit";
import { AppError } from "../utils/app-error";
import { alias, computeSnapshotHash, entryToken, replay, selectWinnerIndices, sha256 } from "./draw-proof";
import { notify } from "./notify.service";
import { refundTable, settleDraw } from "./payout.service";
import { withTableTransaction as atomic } from "./table.service";

export { computeSnapshotHash, selectWinnerIndices, sha256, type VerificationReport } from "./draw-proof";

type Session = ClientSession | null;
type Actor = { actorId?: string | null; req?: Request };
type ScheduleOptions = Actor & {
  tableId: string;
  scheduledAt: Date;
  isSample?: boolean;
  session?: Session;
};

async function audit(
  draw: DrawDocument, action: string, actor: Actor, session: Session,
  metadata: Record<string, unknown> = {},
) {
  await AuditLog.create([{
    actorId: actor.actorId ?? null, action: `draw.${action}`, entityType: "draw",
    entityId: String(draw._id), metadata, ip: actor.req?.ip?.slice(0, 80),
    userAgent: actor.req?.get("user-agent")?.slice(0, 400),
  }], { session });
}

function emit(draw: DrawDocument, event: string, tableStatus?: string) {
  const drawId = String(draw._id);
  const tableId = String(draw.tableId);
  emitDrawEvent(drawId, tableId, `draw:${event}`, { drawId, tableId, status: draw.status });
  if (tableStatus) {
    emitTableEvent(tableId, "table:updated", { tableId, status: tableStatus, registrationOpen: false });
  }
}

export async function scheduleDraw(options: ScheduleOptions) {
  const { tableId, scheduledAt } = options;
  async function schedule(session: Session) {
    const table = await Table.findById(tableId).session(session);
    if (!table) throw new AppError("Table not found", 404);
    if (!Number.isFinite(scheduledAt.getTime()) || scheduledAt.getTime() !== table.drawScheduledAt.getTime() ||
        scheduledAt <= new Date() || table.participationMode !== "free" ||
        ["drawing", "completed", "cancelled"].includes(table.status)) {
      throw new AppError("A draw needs a future date matching an eligible free table", 409);
    }
    const active = await Draw.findOne({ tableId, status: { $in: ["scheduled", "locked", "processing"] } }).session(session);
    if (active) {
      if (active.status === "scheduled" && active.scheduledAt.getTime() === scheduledAt.getTime()) {
        return { draw: active, created: false };
      }
      throw new AppError("Table already has an active draw", 409);
    }
    const seed = randomBytes(32).toString("hex");
    const [created] = await Draw.create([{
      tableId, scheduledAt, identifier: `DRAW-${randomBytes(8).toString("hex").toUpperCase()}`,
      winnerCountSnapshot: table.winnerCount, seedCommitment: sha256(seed),
      seedSealed: seed, isSample: options.isSample ?? table.isSample,
    }], { session });
    await audit(created, "schedule", options, session, {
      tableId, scheduledAt: scheduledAt.toISOString(), commitment: created.seedCommitment,
    });
    // create() includes select:false values, unlike a fresh query.
    const draw = await Draw.findById(created._id).session(session).orFail();
    return { draw, created: true };
  }
  try {
    const { draw, created } = options.session ? await schedule(options.session) : await atomic(schedule);
    if (created && !options.session) emit(draw, "scheduled");
    return draw;
  } catch (error) {
    if ((error as { code?: number }).code !== 11000) throw error;
    throw new AppError("Table already has a scheduled draw", 409);
  }
}

async function eligibleEntries(draw: DrawDocument, table: TableDocument, session: Session) {
  const participants = await Participant.find({
    tableId: table._id, status: "active",
    joinedAt: {
      $lt: table.registrationClosesAt ?? draw.scheduledAt,
      ...(table.registrationOpensAt ? { $gte: table.registrationOpensAt } : {}),
    },
  }).select("userId").session(session).lean();
  if (participants.length > table.maxParticipants) throw new AppError("Table capacity exceeded", 409);
  const policy = await PlatformSettings.findOne({ key: "singleton" }).session(session);
  const ids = participants.map(p => p.userId);
  const paused = await MemberPreference.distinct("userId", {
    userId: { $in: ids }, pausedUntil: { $gt: new Date() },
  }).session(session);
  const users = await User.find({
    _id: { $in: ids, $nin: paused }, isActive: true, suspendedAt: null,
    ageConfirmed: true, role: "user",
    ...(policy?.requireEmailVerification !== false ? { emailVerified: true } : {}),
  }).select("jurisdiction confirmedMinAge").session(session).lean();
  const allowed = policy?.jurisdictionsAllowed ?? [];
  const blocked = policy?.jurisdictionsBlocked ?? [];
  const valid = new Set(users.filter(u => {
    const region = (u.jurisdiction ?? "").toUpperCase();
    return (u.confirmedMinAge ?? 18) >= (policy?.minAge ?? 18) &&
      (!allowed.length || allowed.includes(region)) && !blocked.includes(region);
  }).map(u => String(u._id)));
  const entries = participants.filter(p => valid.has(String(p.userId))).map(p => ({
    participantId: p._id, userId: p.userId, token: entryToken(draw, p._id, p.userId),
  })).sort((a, b) => a.token < b.token ? -1 : a.token > b.token ? 1 : 0);
  if (entries.length < draw.winnerCountSnapshot || entries.length !== valid.size) {
    throw new AppError(`Not enough distinct eligible entries (${entries.length}) for ${draw.winnerCountSnapshot} winners`, 409);
  }
  if (table.minParticipants && entries.length < table.minParticipants) {
    throw new AppError(`The table requires ${table.minParticipants} eligible participants; ${entries.length} qualified. Cancel to refund reservations.`, 409);
  }
  return entries;
}

type Transition = "execute" | "publish" | "cancel";
type Frozen = NonNullable<DrawDocument["frozen"]>;
type Change = {
  draw: DrawDocument;
  recipients?: Frozen;
  changed: boolean;
};

// Only the lock owner can commit or unwind a transition. On standalone MongoDB
// the final draw CAS is the visibility barrier for every results query.
async function transition(
  id: string, action: Transition, actor: Actor, reason?: string,
): Promise<Change> {
  if (!Types.ObjectId.isValid(id)) throw new AppError("Invalid draw id", 400);
  return atomic(async session => {
    const lockId = randomUUID();
    const now = new Date();
    const prior = await Draw.findOneAndUpdate({
      _id: id,
      ...(action === "execute" ? { status: "scheduled", scheduledAt: { $lte: now }, executedAt: null }
        : action === "publish" ? { status: "processing", verifiedAt: { $ne: null }, verifiedBy: { $ne: null } }
        : { status: { $in: ["scheduled", "processing"] } }),
    }, { $set: { status: "locked", lockedAt: now, lockId } }, {
      session, returnDocument: "before",
    }).select("+seedSealed +entryKey +frozen");
    if (!prior) {
      const current = await Draw.findById(id).session(session);
      if (!current) throw new AppError("Draw not found", 404);
      if ((action === "execute" && current.executedAt && ["processing", "published"].includes(current.status)) ||
          (action === "publish" && current.status === "published") ||
          (action === "cancel" && current.status === "cancelled" && reason === current.cancellationReason)) {
        return { draw: current, changed: false };
      }
      throw new AppError(action === "publish" ? "Only a verified, completed draw can be published"
        : action === "execute" && current.scheduledAt > now ? "The scheduled draw time has not arrived"
        : `Cannot ${action} a ${current.status} draw`, 409);
    }

    const lock = { _id: id, status: "locked", lockId } as const;
    let tableBefore: TableDocument | null = null;
    const tableStatus = action === "execute" ? "drawing" : action === "publish" ? "completed" : "cancelled";
    try {
      const criteria: QueryFilter<TableDocument> = action === "execute"
        ? { status: "closed", registrationOpen: false, participationMode: "free",
            drawScheduledAt: prior.scheduledAt, winnerCount: prior.winnerCountSnapshot }
        : action === "publish" ? { status: "drawing", registrationOpen: false }
        : { status: { $nin: ["completed", "cancelled"] } };
      tableBefore = await Table.findOneAndUpdate({ _id: prior.tableId, ...criteria }, {
        $set: { status: tableStatus, registrationOpen: false,
          ...(action === "cancel" ? { cancellationReason: reason, cancelledAt: now } : {}) },
      }, { session, returnDocument: "before" });
      if (!tableBefore) {
        throw new AppError("Table state or schedule changed. Execution requires closed registration.", 409);
      }

      let fields: Record<string, unknown>;
      let recipients: Frozen | undefined;
      let metadata: Record<string, unknown> = {};
      if (action === "execute") {
        if (!/^[a-f0-9]{64}$/.test(prior.entryKey) || !prior.seedSealed || sha256(prior.seedSealed) !== prior.seedCommitment) {
          throw new AppError("Seed integrity check failed", 409);
        }
        const entries = await eligibleEntries(prior, tableBefore, session);
        const hash = computeSnapshotHash(entries.map(e => e.token));
        const indices = selectWinnerIndices(entries.length, prior.winnerCountSnapshot, prior.seedSealed, hash);
        const configuration = {
          tableName: tableBefore.name, capacity: tableBefore.maxParticipants,
          winnerCount: prior.winnerCountSnapshot, rules: tableBefore.rules,
          registrationOpensAt: tableBefore.registrationOpensAt,
          registrationClosesAt: tableBefore.registrationClosesAt ?? prior.scheduledAt,
          scheduledAt: prior.scheduledAt,
          // Settlement uses these frozen rules, never the live table.
          economy: (tableBefore.economy as { toObject?: () => unknown } | null)?.toObject?.() ?? tableBefore.economy ?? null,
          configVersion: tableBefore.configVersion ?? 1,
        };
        fields = {
          status: "processing", executedAt: now, executedBy: actor.actorId ?? null,
          participantsSnapshotHash: hash, participantsSnapshotCount: entries.length, frozen: { entries, indices, configuration },
        };
        recipients = { entries, indices } as Frozen;
        metadata = { snapshotHash: hash, participants: entries.length, winners: indices.length };
      } else if (action === "publish") {
        if (!prior.frozen || !replay(prior).verified) throw new AppError("Verification failed; publication blocked", 409);
        const publishedAt = await stageResults(prior, prior.frozen, now, session);
        fields = { status: "published", publishedAt, publishedBy: actor.actorId, seedReveal: prior.seedSealed };
        recipients = prior.frozen;
        metadata = { snapshotHash: prior.participantsSnapshotHash, winners: prior.winnerCountSnapshot };
      } else {
        fields = { status: "cancelled", cancelledAt: now, cancelledBy: actor.actorId, cancellationReason: reason };
        metadata = { reason };
      }

      await audit(prior, action, actor, session, metadata);
      const draw = await Draw.findOneAndUpdate(lock, { $set: { ...fields, lockId: null } }, {
        session, returnDocument: "after",
      });
      if (!draw) throw new AppError("Lost draw lock", 409);
      return { draw, recipients, changed: true };
    } catch (error) {
      if (!session && await Draw.exists(lock)) {
        if (tableBefore) {
          await Table.updateOne({ _id: prior.tableId, status: tableStatus }, {
            $set: { status: tableBefore.status, registrationOpen: tableBefore.registrationOpen,
              cancellationReason: tableBefore.cancellationReason, cancelledAt: tableBefore.cancelledAt },
          });
        }
        await Draw.updateOne(lock, { $set: { status: prior.status, lockedAt: prior.lockedAt, lockId: null } });
      }
      throw error;
    }
  });
}

async function stageResults(draw: DrawDocument, frozen: Frozen, now: Date, session: Session) {
  // Bypass the published-only read guard solely while holding the publication lock.
  const existing = await DrawResult.collection.find({ drawId: draw._id }, { session: session ?? undefined })
    .sort({ placement: 1 }).toArray();
  const publishedAt = existing[0]?.publishedAt ?? now;
  const rows = frozen.indices.map((participantIndex, i) => {
    const entry = frozen.entries[participantIndex];
    return {
      drawId: draw._id, tableId: draw.tableId, userId: entry.userId, token: entry.token,
      displayName: alias(entry.token), participantIndex, placement: i + 1, publishedAt, isSample: draw.isSample,
    };
  });
  // Ordered inserts can leave a prefix on a standalone. Never accept conflicting
  // duplicates or replace stored results; resume only an exact prefix.
  if (existing.length > rows.length || existing.some((row, i) =>
    row.placement !== i + 1 || row.participantIndex !== rows[i].participantIndex ||
    row.token !== rows[i].token || row.displayName !== rows[i].displayName ||
    String(row.tableId) !== String(draw.tableId) || String(row.userId) !== String(rows[i].userId) ||
    row.publishedAt?.getTime() !== publishedAt.getTime())) {
    throw new AppError("Conflicting result records; publication blocked", 409);
  }
  if (existing.length < rows.length) {
    await DrawResult.insertMany(rows.slice(existing.length), { session, ordered: true });
  }
  return publishedAt;
}

async function announce({ draw, recipients, changed }: Change) {
  if (!changed || !recipients) return;
  const published = draw.status === "published";
  emit(draw, published ? "published" : "completed", published ? "completed" : "drawing");
  const placements = new Map(recipients.indices.map((index, i) => [index, i + 1]));
  for (let offset = 0; offset < recipients.entries.length; offset += 10) {
    await Promise.allSettled(recipients.entries.slice(offset, offset + 10).map((entry, i) => {
      const placement = placements.get(offset + i);
      return notify(String(entry.userId), "draw", published ? "Results published" : "Draw completed",
        !published ? `${draw.identifier} is awaiting verification.`
          : placement ? `You placed #${placement} in ${draw.identifier}.`
          : `${draw.identifier} results are ready to verify.`, `/draws/${draw._id}`);
    }));
  }
}

export async function executeDraw(options: Actor & { drawId: string; publish?: boolean }) {
  if (options.publish) throw new AppError("Execute, verify and publish separately", 409);
  const change = await transition(options.drawId, "execute", options);
  await announce(change);
  return { draw: change.draw, results: [], snapshotHash: change.draw.participantsSnapshotHash };
}

export async function publishDraw(drawId: string, actorId: string, req?: Request) {
  const change = await transition(drawId, "publish", { actorId, req });
  await announce(change);
  // Settlement is idempotent and resumable; a failure here is retried by the worker.
  await settleDraw(drawId).catch((error: unknown) => {
    console.error("Prize settlement deferred", drawId, error instanceof Error ? error.message : "");
  });
  return change.draw;
}

export async function cancelDraw(drawId: string, reason: string, actorId: string, req?: Request) {
  const trimmed = reason.trim();
  if (trimmed.length < 3 || trimmed.length > 240) throw new AppError("A cancellation reason (3–240 characters) is required", 400);
  const change = await transition(drawId, "cancel", { actorId, req }, trimmed);
  if (change.changed) emit(change.draw, "cancelled", "cancelled");
  await refundTable(change.draw.tableId).catch((error: unknown) => {
    console.error("Refund deferred", drawId, error instanceof Error ? error.message : "");
  });
  return change.draw;
}

export async function verifyDraw(drawId: string) {
  const draw = await Draw.findById(drawId).select("+frozen +entryKey");
  if (!draw) throw new AppError("Draw not found", 404);
  if (draw.status !== "published") throw new AppError("Only published draws can be verified publicly", 409);
  const rows = await DrawResult.find({ drawId }).sort({ placement: 1 });
  return replay(draw, rows);
}

export async function verifyAdminDraw(drawId: string, actorId?: string, req?: Request) {
  const draw = await Draw.findById(drawId).select("+seedSealed +entryKey +frozen");
  if (!draw) throw new AppError("Draw not found", 404);
  if (draw.status === "published") return verifyDraw(drawId);
  if (draw.status !== "processing" || !draw.executedAt) throw new AppError("Draw has not completed", 409);
  const report = replay(draw);
  if (actorId && (!draw.verifiedAt || !report.verified)) {
    await atomic(async session => {
      const lockId = randomUUID();
      const locked = await Draw.findOneAndUpdate({
        _id: drawId, status: "processing", verifiedAt: draw.verifiedAt,
        participantsSnapshotHash: draw.participantsSnapshotHash,
      }, { $set: { status: "locked", lockId } }, { session });
      if (!locked) throw new AppError("Draw changed; refresh and retry", 409);
      const lock = { _id: drawId, status: "locked", lockId } as const;
      try {
        await audit(draw, "verify", { actorId, req }, session, { verified: report.verified, reason: report.reason });
        const result = await Draw.updateOne(lock, { $set: {
          status: "processing", lockId: null, verifiedAt: report.verified ? new Date() : null,
          verifiedBy: report.verified ? actorId : null,
        } }, { session: session ?? undefined });
        if (!result.matchedCount) throw new AppError("Lost verification lock", 409);
      } catch (error) {
        if (!session) await Draw.updateOne(lock, { $set: { status: "processing", lockId: null } });
        throw error;
      }
    });
    if (report.verified) emit(draw, "verified");
  }
  return report;
}
