import { randomBytes } from "node:crypto";
import type { Request } from "express";
import { Types, type ClientSession } from "mongoose";
import { Bid } from "../models/bid.model";
import { Participant, type ParticipantDocument } from "../models/participant.model";
import { Table, type TableDocument } from "../models/table.model";
import { INTERNAL_ASSET, INTERNAL_DECIMALS } from "../models/wallet-account.model";
import { emitTableEvent } from "../sockets/emit";
import { AppError } from "../utils/app-error";
import { formatMinor, fromDecimal128, toDecimal128, toMinor, type Minor } from "../utils/money";
import { recordAudit } from "./audit.service";
import { post, userAccount } from "./ledger.service";
import { withTableTransaction } from "./transaction";

type Session = ClientSession | null | undefined;
const biddable = ["open", "almost_full", "full"];

export function bidDeadline(table: TableDocument) {
  return table.economy?.bidding?.deadline ?? table.registrationClosesAt ?? table.drawScheduledAt;
}

export function validateBidAmount(table: TableDocument, amount: Minor) {
  const bidding = table.economy?.bidding;
  if (!bidding?.enabled) throw new AppError("Bidding is not enabled for this table", 409);
  const min = fromDecimal128(bidding.minBid);
  const max = fromDecimal128(bidding.maxBid);
  const step = fromDecimal128(bidding.increment);
  if (amount < min) throw new AppError(`Minimum bid is ${formatMinor(min, INTERNAL_DECIMALS)} credits`, 400);
  if (amount > max) throw new AppError(`Maximum bid is ${formatMinor(max, INTERNAL_DECIMALS)} credits`, 400);
  if (step > 0n && (amount - min) % step !== 0n) {
    throw new AppError(`Bids must increase from the minimum in steps of ${formatMinor(step, INTERNAL_DECIMALS)} credits`, 400);
  }
}

// Reserves one bid for an active membership. The per-user limit is enforced by
// an atomic counter on the membership, so concurrent requests cannot exceed it.
export async function reserveBid(input: {
  table: TableDocument; participant: ParticipantDocument; amount: Minor; idempotencyKey: string; session?: Session;
}) {
  const { table, participant, amount, session } = input;
  const now = new Date();
  if (!table.registrationOpen || !biddable.includes(table.status) || bidDeadline(table) <= now) {
    throw new AppError("Bidding has closed for this table", 409);
  }
  validateBidAmount(table, amount);
  const replay = await Bid.findOne({ idempotencyKey: input.idempotencyKey }).session(session ?? null);
  if (replay) {
    if (fromDecimal128(replay.amount) !== amount || String(replay.participantId) !== String(participant._id)) {
      throw new AppError("Idempotency key was already used for a different bid", 409);
    }
    return { bid: replay, replayed: true };
  }
  const max = table.economy?.bidding?.maxBidsPerUser ?? 1;
  const seq = participant.entrySequence ?? 0;
  const counted = await Participant.findOneAndUpdate(
    { _id: participant._id, status: "active", entrySequence: seq, bidCount: { $lt: max } },
    { $inc: { bidCount: 1 } }, { returnDocument: "after", ...(session ? { session } : {}) },
  );
  if (!counted) throw new AppError(`You can place at most ${max} bid${max === 1 ? "" : "s"} on this table`, 409);
  const account = await userAccount(participant.userId, "internal", INTERNAL_ASSET, session);
  const [bid] = await Bid.create([{
    reference: `BID-${randomBytes(6).toString("hex").toUpperCase()}`, tableId: table._id, userId: participant.userId,
    participantId: participant._id, entrySequence: seq, sequence: counted.bidCount, amount: toDecimal128(amount),
    currency: INTERNAL_ASSET, idempotencyKey: input.idempotencyKey,
  }], session ? { session } : {});
  try {
    const tx = await post({
      type: "BID_RESERVE", idempotencyKey: `BID_RESERVE:${bid._id}`, session, tableId: table._id,
      participantId: participant._id, bidId: bid._id, memo: `Bid ${bid.reference} on ${table.name}`,
      postings: [
        { accountId: account._id, bucket: "available", amount: -amount },
        { accountId: account._id, bucket: "reserved", amount },
      ],
    });
    await Bid.updateOne({ _id: bid._id }, { $set: { reserveTxId: tx._id } }, session ? { session } : {});
    bid.reserveTxId = tx._id;
  } catch (error) {
    if (!session) {
      await Bid.deleteOne({ _id: bid._id, reserveTxId: null });
      await Participant.updateOne({ _id: participant._id, entrySequence: seq, bidCount: { $gt: 0 } }, { $inc: { bidCount: -1 } });
    }
    throw error;
  }
  return { bid, replayed: false };
}

export async function placeBid(req: Request, tableRef: string, userId: string, input: { amount: string; idempotencyKey: string }) {
  const lookup = Types.ObjectId.isValid(tableRef) ? { $or: [{ slug: tableRef }, { _id: tableRef }] } : { slug: tableRef };
  const amount = toMinor(input.amount, INTERNAL_DECIMALS);
  await userAccount(userId, "internal", INTERNAL_ASSET);
  const { bid, replayed, table } = await withTableTransaction(async (session) => {
    const table = await Table.findOne({ ...lookup, visibility: { $in: ["public", "unlisted"] }, participationMode: "free" }).session(session);
    if (!table || ["draft", "cancelled"].includes(table.status)) throw new AppError("Table not found", 404);
    const participant = await Participant.findOne({ tableId: table._id, userId, status: "active" }).session(session);
    if (!participant) throw new AppError("Join this table before placing a bid", 409);
    const result = await reserveBid({ table, participant, amount, idempotencyKey: `BID:${userId}:${input.idempotencyKey}`, session });
    return { ...result, table };
  });
  if (!replayed) {
    await recordAudit({ actorId: userId, action: "table.bid", entityType: "table", entityId: String(table._id), req,
      metadata: { bidId: String(bid._id), amount: input.amount } });
    void emitTableEvent(String(table._id), "table:bid_activity");
  }
  return serializeBid(bid, table.name, table.slug);
}

export function serializeBid(bid: NonNullable<Awaited<ReturnType<typeof Bid.findOne>>>, tableName?: string, tableSlug?: string) {
  return {
    id: String(bid._id),
    reference: bid.reference,
    tableId: String(bid.tableId),
    tableName: tableName ?? "",
    tableSlug: tableSlug ?? "",
    sequence: bid.sequence,
    amount: formatMinor(fromDecimal128(bid.amount), INTERNAL_DECIMALS),
    currency: bid.currency,
    status: bid.status,
    createdAt: bid.createdAt.toISOString(),
  };
}

export async function listMyBids(userId: string) {
  const bids = await Bid.find({ userId, reserveTxId: { $ne: null } }).sort({ createdAt: -1 }).limit(200);
  const tables = await Table.find({ _id: { $in: bids.map((b) => b.tableId) } }).select("name slug");
  const byId = new Map(tables.map((t) => [String(t._id), t]));
  return bids.map((bid) => serializeBid(bid, byId.get(String(bid.tableId))?.name, byId.get(String(bid.tableId))?.slug));
}

export async function listTableBids(tableId: string, options: { page: number; pageSize: number }) {
  const filter = { tableId: new Types.ObjectId(tableId), reserveTxId: { $ne: null } };
  const [items, total, totals] = await Promise.all([
    Bid.find(filter).sort({ createdAt: -1, _id: -1 }).skip((options.page - 1) * options.pageSize).limit(options.pageSize),
    Bid.countDocuments(filter),
    Bid.aggregate<{ _id: string; count: number; amount: unknown }>([
      { $match: filter }, { $group: { _id: "$status", count: { $sum: 1 }, amount: { $sum: "$amount" } } },
    ]),
  ]);
  return {
    items: items.map((bid) => ({ ...serializeBid(bid), userId: String(bid.userId), participantId: String(bid.participantId) })),
    totals: totals.map((row) => ({ status: row._id, count: row.count, amount: formatMinor(fromDecimal128(row.amount), INTERNAL_DECIMALS) })),
    pagination: { ...options, total, pages: Math.ceil(total / options.pageSize) },
  };
}
