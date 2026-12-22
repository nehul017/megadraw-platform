import { Types } from "mongoose";
import { Bid } from "../models/bid.model";
import { Draw } from "../models/draw.model";
import { LedgerTransaction } from "../models/ledger-transaction.model";
import { Participant, type ParticipantDocument } from "../models/participant.model";
import { PrizeAllocation } from "../models/prize-allocation.model";
import { Settlement } from "../models/settlement.model";
import { Table } from "../models/table.model";
import { INTERNAL_ASSET, INTERNAL_DECIMALS } from "../models/wallet-account.model";
import { AppError } from "../utils/app-error";
import { BPS_TOTAL, bpsOf, formatMinor, fromDecimal128, toDecimal128, type Minor } from "../utils/money";
import { alias, sha256 } from "./draw-proof";
import { post, systemAccount, userAccount } from "./ledger.service";

type Session = import("mongoose").ClientSession | null | undefined;

export interface Tier { fromRank: number; toRank: number; bps: number; label?: string }

export function defaultTiers(winnerCount: number): Tier[] {
  return [{ fromRank: 1, toRank: winnerCount, bps: 10_000, label: winnerCount === 1 ? "Winner" : "Equal split" }];
}

export function payoutIssues(tiers: Tier[], winnerCount: number) {
  const issues: string[] = [];
  if (!tiers.length) return ["Add at least one payout tier"];
  const sorted = [...tiers].sort((a, b) => a.fromRank - b.fromRank);
  let expected = 1;
  for (const tier of sorted) {
    if (!Number.isInteger(tier.fromRank) || !Number.isInteger(tier.toRank) || tier.toRank < tier.fromRank) {
      issues.push(`Tier ${tier.fromRank}-${tier.toRank} has an invalid rank range`);
    } else if (tier.fromRank !== expected) {
      issues.push(tier.fromRank < expected
        ? `Tier starting at winner ${tier.fromRank} overlaps a previous tier`
        : `Winners ${expected}-${tier.fromRank - 1} are not assigned to a tier`);
    }
    if (!Number.isInteger(tier.bps) || tier.bps <= 0) issues.push(`Tier ${tier.fromRank}-${tier.toRank} needs a positive percentage`);
    expected = Math.max(expected, tier.toRank + 1);
  }
  if (expected - 1 !== winnerCount) {
    issues.push(expected - 1 < winnerCount
      ? `Winners ${expected}-${winnerCount} are not assigned to a tier`
      : `Tiers cover ${expected - 1} winners but the table has ${winnerCount}`);
  }
  const total = sorted.reduce((sum, tier) => sum + tier.bps, 0);
  if (total !== 10_000) issues.push(`Payout tiers total ${(total / 100).toFixed(2)}%; they must total exactly 100%`);
  return issues;
}

export interface AllocationLine { winnerNumber: number; tier: Tier; shareBps: number; amount: Minor }

// Floors every share; the undistributed remainder is reported, never spread silently.
export function computeAllocation(pool: Minor, deductionBps: number, tiers: Tier[], winnerCount: number) {
  const issues = payoutIssues(tiers, winnerCount);
  if (issues.length) throw new AppError(issues[0], 400);
  if (pool < 0n) throw new AppError("Pool cannot be negative", 400);
  const deduction = bpsOf(pool, deductionBps);
  const distributable = pool - deduction;
  const lines: AllocationLine[] = [];
  for (const tier of [...tiers].sort((a, b) => a.fromRank - b.fromRank)) {
    const winners = BigInt(tier.toRank - tier.fromRank + 1);
    const tierAmount = (distributable * BigInt(tier.bps)) / BPS_TOTAL;
    const each = tierAmount / winners;
    for (let rank = tier.fromRank; rank <= tier.toRank; rank += 1) {
      lines.push({ winnerNumber: rank, tier, shareBps: tier.bps / Number(winners), amount: each });
    }
  }
  const allocated = lines.reduce((sum, line) => sum + line.amount, 0n);
  return { pool, deduction, distributable, allocated, remainder: distributable - allocated, lines };
}

type EconomyLike = {
  joiningFee?: unknown;
  bidding?: { enabled?: boolean | null } | null;
  payout?: { deductionBps?: number | null; tiers?: Tier[] | null } | null;
} | null | undefined;

export function hasEconomy(economy: EconomyLike) {
  return fromDecimal128(economy?.joiningFee) > 0n || Boolean(economy?.bidding?.enabled);
}

// ---------- reservations ----------

// A fee counts only when its reservation journal was recorded on the membership,
// so a capture or release can never draw on funds reserved for another table.
function feeOf(participant: Pick<ParticipantDocument, "joiningFee" | "joiningFeeTxId">) {
  return participant.joiningFeeTxId ? fromDecimal128(participant.joiningFee) : 0n;
}

async function alreadyPosted(key: string, session?: Session) {
  return LedgerTransaction.exists({ idempotencyKey: key, state: "committed" }).session(session ?? null);
}

// Returns reserved joining fee and bids for one membership to available balance.
export async function releaseEntry(
  participant: ParticipantDocument, reason: "leave" | "refund" | "ineligible", session?: Session,
) {
  const userId = participant.userId;
  const entry = `${participant._id}:${participant.entrySequence ?? 0}`;
  const fee = feeOf(participant);
  if (fee > 0n && !await alreadyPosted(`JOIN_FEE_CAPTURE:${entry}`, session)) {
    const account = await userAccount(userId, "internal", INTERNAL_ASSET, session);
    await post({
      type: "JOIN_FEE_RELEASE", idempotencyKey: `JOIN_FEE_RELEASE:${entry}`, session,
      memo: `Joining fee returned (${reason})`, tableId: participant.tableId, participantId: participant._id,
      postings: [
        { accountId: account._id, bucket: "reserved", amount: -fee },
        { accountId: account._id, bucket: "available", amount: fee },
      ],
    });
  }
  const bids = await Bid.find({
    participantId: participant._id, entrySequence: participant.entrySequence ?? 0, status: "reserved",
    reserveTxId: { $ne: null },
  }).session(session ?? null);
  for (const bid of bids) {
    const account = await userAccount(userId, "internal", bid.currency, session);
    const amount = fromDecimal128(bid.amount);
    const tx = await post({
      type: "BID_RELEASE", idempotencyKey: `BID_RELEASE:${bid._id}`, session,
      memo: `Bid ${bid.reference} returned (${reason})`, tableId: bid.tableId, participantId: participant._id, bidId: bid._id,
      postings: [
        { accountId: account._id, bucket: "reserved", amount: -amount },
        { accountId: account._id, bucket: "available", amount },
      ],
    });
    await Bid.updateOne({ _id: bid._id, status: "reserved" }, { $set: { status: "released", settledTxId: tx._id } }, session ? { session } : {});
  }
}

// Refunds every outstanding reservation on a cancelled table. Safe to repeat.
export async function refundTable(tableId: Types.ObjectId | string) {
  const participants = await Participant.find({ tableId });
  let refunded = 0;
  for (const participant of participants) {
    const reservedBids = await Bid.exists({ participantId: participant._id, status: "reserved", reserveTxId: { $ne: null } });
    if (feeOf(participant) === 0n && !reservedBids) continue;
    await releaseEntry(participant, "refund");
    refunded += 1;
  }
  return refunded;
}

// ---------- settlement ----------

function snapshotEconomy(draw: { frozen?: { configuration?: unknown } | null }) {
  const configuration = draw.frozen?.configuration as { economy?: EconomyLike; configVersion?: number } | undefined;
  return { economy: configuration?.economy, configVersion: configuration?.configVersion ?? 1 };
}

export async function settleDraw(drawId: string) {
  const draw = await Draw.findById(drawId).select("+frozen");
  if (!draw) throw new AppError("Draw not found", 404);
  if (draw.status !== "published" || !draw.frozen) throw new AppError("Only published draws can be settled", 409);
  const table = await Table.findById(draw.tableId);
  if (!table) throw new AppError("Table not found", 404);
  const snap = snapshotEconomy(draw);
  // Draws executed before economy snapshots existed fall back to the locked table rules.
  const economy = snap.economy ?? (table.financialLockedAt ? table.economy : undefined);
  if (!hasEconomy(economy)) return null;

  const settlement = await Settlement.findOneAndUpdate(
    { drawId: draw._id },
    { $setOnInsert: { tableId: table._id, kind: "prize", currency: INTERNAL_ASSET, decimals: INTERNAL_DECIMALS, configVersion: snap.configVersion } },
    { upsert: true, returnDocument: "after" },
  ).orFail();
  if (settlement.status === "completed") return settlement;

  const pool = await systemAccount("internal", INTERNAL_ASSET, `TABLE_POOL:${table._id}`);
  const frozenIds = new Set(draw.frozen.entries.map((entry) => String(entry.participantId)));
  const participants = await Participant.find({ tableId: table._id, status: "active" });
  let gross = 0n;
  let captured = 0;
  let released = 0;
  for (const participant of participants) {
    if (!frozenIds.has(String(participant._id))) {
      await releaseEntry(participant, "ineligible");
      released += 1;
      continue;
    }
    captured += 1;
    const account = await userAccount(participant.userId, "internal", INTERNAL_ASSET);
    const entry = `${participant._id}:${participant.entrySequence ?? 0}`;
    const fee = feeOf(participant);
    if (fee > 0n) {
      gross += fee;
      await post({
        type: "JOIN_FEE_CAPTURE", idempotencyKey: `JOIN_FEE_CAPTURE:${entry}`, drawId: draw._id,
        tableId: table._id, participantId: participant._id, memo: `Joining fee to ${draw.identifier} pool`,
        postings: [
          { accountId: account._id, bucket: "reserved", amount: -fee },
          { accountId: pool._id, bucket: "available", amount: fee },
        ],
      });
    }
    const bids = await Bid.find({
      participantId: participant._id, entrySequence: participant.entrySequence ?? 0,
      status: { $in: ["reserved", "captured"] }, reserveTxId: { $ne: null },
    });
    for (const bid of bids) {
      const amount = fromDecimal128(bid.amount);
      gross += amount;
      const tx = await post({
        type: "BID_CAPTURE", idempotencyKey: `BID_CAPTURE:${bid._id}`, drawId: draw._id, tableId: table._id,
        participantId: participant._id, bidId: bid._id, memo: `Bid ${bid.reference} to ${draw.identifier} pool`,
        postings: [
          { accountId: account._id, bucket: "reserved", amount: -amount },
          { accountId: pool._id, bucket: "available", amount },
        ],
      });
      await Bid.updateOne({ _id: bid._id, status: "reserved" }, { $set: { status: "captured", settledTxId: tx._id } });
    }
  }

  const tiers = (economy?.payout?.tiers?.length ? economy.payout.tiers : defaultTiers(draw.winnerCountSnapshot))
    .map((t) => ({ fromRank: t.fromRank, toRank: t.toRank, bps: t.bps, label: t.label ?? "" }));
  const deductionBps = economy?.payout?.deductionBps ?? 0;
  const plan = computeAllocation(gross, deductionBps, tiers, draw.winnerCountSnapshot);

  if (plan.deduction > 0n) {
    const deductions = await systemAccount("internal", INTERNAL_ASSET, "PLATFORM_DEDUCTIONS");
    await post({
      type: "PLATFORM_DEDUCTION", idempotencyKey: `DEDUCTION:${draw._id}`, drawId: draw._id, tableId: table._id,
      memo: `Approved deduction ${(deductionBps / 100).toFixed(2)}%`,
      postings: [
        { accountId: pool._id, bucket: "available", amount: -plan.deduction },
        { accountId: deductions._id, bucket: "available", amount: plan.deduction },
      ],
    });
  }

  const verificationHash = sha256(JSON.stringify({
    drawId: String(draw._id), snapshotHash: draw.participantsSnapshotHash, gross: gross.toString(),
    deductionBps, tiers, lines: plan.lines.map((l) => [l.winnerNumber, l.amount.toString()]),
  }));
  for (const line of plan.lines) {
    const index = draw.frozen.indices[line.winnerNumber - 1];
    const entry = draw.frozen.entries[index];
    const allocation = await PrizeAllocation.findOneAndUpdate(
      { drawId: draw._id, winnerNumber: line.winnerNumber },
      { $setOnInsert: {
        tableId: table._id, settlementId: settlement._id, winnerReference: alias(entry.token), userId: entry.userId,
        tierLabel: line.tier.label ?? "", tierFromRank: line.tier.fromRank, tierToRank: line.tier.toRank,
        tierBps: line.tier.bps, shareBps: line.shareBps, amount: toDecimal128(line.amount),
        currency: INTERNAL_ASSET, verificationRef: verificationHash,
      } },
      { upsert: true, returnDocument: "after" },
    ).orFail();
    if (fromDecimal128(allocation.amount) !== line.amount) throw new AppError("Stored allocation conflicts with recalculation", 409);
    if (line.amount === 0n || allocation.status === "credited_demo") continue;
    const winner = await userAccount(entry.userId, "internal", INTERNAL_ASSET);
    const tx = await post({
      type: "PRIZE_ALLOCATION", idempotencyKey: `PRIZE:${draw._id}:${line.winnerNumber}`, drawId: draw._id,
      tableId: table._id, memo: `Demo prize #${line.winnerNumber} in ${draw.identifier}`,
      postings: [
        { accountId: pool._id, bucket: "available", amount: -line.amount },
        { accountId: winner._id, bucket: "available", amount: line.amount },
      ],
    });
    await PrizeAllocation.updateOne({ _id: allocation._id, status: "calculated" }, { $set: { status: "credited_demo", ledgerTxId: tx._id } });
  }

  if (plan.remainder > 0n) {
    const rounding = await systemAccount("internal", INTERNAL_ASSET, "ROUNDING_RESERVE");
    await post({
      type: "ROUNDING_REMAINDER", idempotencyKey: `ROUNDING:${draw._id}`, drawId: draw._id, tableId: table._id,
      memo: "Indivisible remainder after floor rounding",
      postings: [
        { accountId: pool._id, bucket: "available", amount: -plan.remainder },
        { accountId: rounding._id, bucket: "available", amount: plan.remainder },
      ],
    });
  }

  return Settlement.findOneAndUpdate({ _id: settlement._id }, { $set: {
    status: "completed", completedAt: new Date(), grossPool: toDecimal128(gross), deduction: toDecimal128(plan.deduction),
    deductionBps, distributable: toDecimal128(plan.distributable), allocated: toDecimal128(plan.allocated),
    roundingRemainder: toDecimal128(plan.remainder), capturedEntries: captured, releasedEntries: released, verificationHash,
  } }, { returnDocument: "after" });
}

// Retries settlements interrupted by a crash or a transient error.
export async function resumeSettlements() {
  const pending = await Settlement.find({ status: "processing", updatedAt: { $lt: new Date(Date.now() - 30_000) } }).limit(20);
  for (const settlement of pending) {
    await settleDraw(String(settlement.drawId)).catch((error: unknown) => {
      console.error("Settlement retry failed", String(settlement.drawId), error instanceof Error ? error.message : "");
    });
  }
}

export function serializeSettlement(settlement: NonNullable<Awaited<ReturnType<typeof Settlement.findOne>>>) {
  const d = settlement.decimals;
  return {
    id: String(settlement._id),
    drawId: String(settlement.drawId),
    tableId: String(settlement.tableId),
    status: settlement.status,
    currency: settlement.currency,
    grossPool: formatMinor(fromDecimal128(settlement.grossPool), d),
    deduction: formatMinor(fromDecimal128(settlement.deduction), d),
    deductionPercent: settlement.deductionBps / 100,
    distributable: formatMinor(fromDecimal128(settlement.distributable), d),
    allocated: formatMinor(fromDecimal128(settlement.allocated), d),
    roundingRemainder: formatMinor(fromDecimal128(settlement.roundingRemainder), d),
    capturedEntries: settlement.capturedEntries,
    releasedEntries: settlement.releasedEntries,
    verificationHash: settlement.verificationHash,
    completedAt: settlement.completedAt?.toISOString() ?? null,
  };
}

export function serializeAllocation(allocation: NonNullable<Awaited<ReturnType<typeof PrizeAllocation.findOne>>>, includeUser = false) {
  return {
    id: String(allocation._id),
    drawId: String(allocation.drawId),
    tableId: String(allocation.tableId),
    winnerNumber: allocation.winnerNumber,
    winnerReference: allocation.winnerReference,
    tier: allocation.tierLabel || (allocation.tierFromRank === allocation.tierToRank
      ? `Winner ${allocation.tierFromRank}` : `Winners ${allocation.tierFromRank}–${allocation.tierToRank}`),
    tierPercent: allocation.tierBps / 100,
    sharePercent: Math.round(allocation.shareBps) / 100,
    amount: formatMinor(fromDecimal128(allocation.amount), INTERNAL_DECIMALS),
    currency: allocation.currency,
    status: allocation.status,
    verificationRef: allocation.verificationRef,
    ...(includeUser ? { userId: String(allocation.userId) } : {}),
    createdAt: allocation.createdAt.toISOString(),
  };
}
