import { randomBytes } from "node:crypto";
import { Types, type ClientSession } from "mongoose";
import { CryptoAsset } from "../models/crypto-asset.model";
import {
  LedgerTransaction, type Bucket, type LedgerTransactionDocument, type LedgerType,
} from "../models/ledger-transaction.model";
import {
  INTERNAL_ASSET, INTERNAL_DECIMALS, WalletAccount, type WalletAccountDocument, type WalletKind,
} from "../models/wallet-account.model";
import { AppError } from "../utils/app-error";
import { formatMinor, fromDecimal128, toDecimal128, type Minor } from "../utils/money";

type Session = ClientSession | null | undefined;
const opts = (session: Session) => (session ? { session } : {});

export interface Posting { accountId: Types.ObjectId; bucket: Bucket; amount: Minor }

export interface PostInput {
  type: LedgerType;
  idempotencyKey: string;
  postings: Posting[];
  memo?: string;
  userIds?: Array<Types.ObjectId | string>;
  tableId?: Types.ObjectId | string | null;
  drawId?: Types.ObjectId | string | null;
  participantId?: Types.ObjectId | string | null;
  bidId?: Types.ObjectId | string | null;
  reversalOf?: Types.ObjectId | null;
  createdBy?: Types.ObjectId | string | null;
  simulated?: boolean;
  session?: Session;
}

function accountNumber(prefix: string) {
  return `${prefix}-${randomBytes(6).toString("hex").toUpperCase()}`;
}

async function assetDecimals(kind: WalletKind, asset: string) {
  if (kind === "internal") {
    if (asset !== INTERNAL_ASSET) throw new AppError("Unknown internal asset", 400);
    return INTERNAL_DECIMALS;
  }
  const record = await CryptoAsset.findOne({ key: asset }).lean();
  if (!record) throw new AppError("Unknown crypto asset", 400);
  return record.decimals;
}

async function upsertAccount(filter: Record<string, unknown>, insert: Record<string, unknown>, session: Session) {
  try {
    return await WalletAccount.findOneAndUpdate(filter, { $setOnInsert: insert }, {
      upsert: true, returnDocument: "after", setDefaultsOnInsert: true, ...opts(session),
    }).orFail();
  } catch (error) {
    // Two first-time requests can race the upsert; the loser reads the winner.
    if ((error as { code?: number }).code !== 11000) throw error;
    return WalletAccount.findOne(filter).session(session ?? null).orFail();
  }
}

export async function userAccount(userId: Types.ObjectId | string, kind: WalletKind, asset: string, session?: Session) {
  const decimals = await assetDecimals(kind, asset);
  const owner = new Types.ObjectId(String(userId));
  return upsertAccount({ ownerType: "user", userId: owner, kind, asset }, {
    accountNumber: accountNumber(kind === "internal" ? "IC" : "CW"), decimals,
    simulated: kind === "crypto",
  }, session);
}

export async function systemAccount(kind: WalletKind, asset: string, purpose: string, session?: Session, allowNegative = false) {
  const decimals = await assetDecimals(kind, asset);
  return upsertAccount({ ownerType: "system", asset, purpose }, {
    accountNumber: accountNumber("SYS"), kind, decimals, allowNegative, userId: null,
  }, session);
}

function sameSpec(existing: LedgerTransactionDocument, input: PostInput) {
  return existing.type === input.type && existing.postings.length === input.postings.length &&
    existing.postings.every((p, i) => String(p.accountId) === String(input.postings[i].accountId) &&
      p.bucket === input.postings[i].bucket && fromDecimal128(p.amount) === input.postings[i].amount);
}

async function revert(txId: Types.ObjectId, applied: Posting[], session: Session) {
  const byAccount = new Map<string, Record<string, Types.Decimal128>>();
  const totals = new Map<string, Partial<Record<Bucket, Minor>>>();
  for (const p of applied) {
    const t = totals.get(String(p.accountId)) ?? {};
    t[p.bucket] = (t[p.bucket] ?? 0n) - p.amount;
    totals.set(String(p.accountId), t);
  }
  for (const [id, t] of totals) {
    byAccount.set(id, Object.fromEntries(Object.entries(t).map(([bucket, v]) => [bucket, toDecimal128(v!)])));
  }
  for (const [accountId, inc] of byAccount) {
    await WalletAccount.updateOne({ _id: accountId, pending: txId }, { $inc: inc, $pull: { pending: txId } }, opts(session));
  }
}

// Posts a balanced journal and applies it to account projections exactly once.
export async function post(input: PostInput): Promise<LedgerTransactionDocument> {
  const { postings, session } = input;
  if (postings.length < 2 || postings.some((p) => p.amount === 0n)) {
    throw new AppError("A journal needs at least two non-zero postings", 400);
  }
  if (postings.reduce((sum, p) => sum + p.amount, 0n) !== 0n) {
    throw new AppError("Journal postings must balance", 500);
  }
  const accounts = await WalletAccount.find({ _id: { $in: postings.map((p) => p.accountId) } })
    .session(session ?? null);
  const byId = new Map(accounts.map((a) => [String(a._id), a]));
  const first = byId.get(String(postings[0].accountId));
  if (!first || postings.some((p) => {
    const account = byId.get(String(p.accountId));
    return !account || account.asset !== first.asset || account.kind !== first.kind;
  })) {
    throw new AppError("All postings must use existing accounts of one asset and wallet type", 400);
  }
  if (accounts.some((a) => a.status !== "active")) throw new AppError("Wallet account is frozen", 423);

  const existing = await LedgerTransaction.findOne({ idempotencyKey: input.idempotencyKey }).session(session ?? null);
  if (existing) {
    if (!sameSpec(existing, input)) throw new AppError("Idempotency key was already used for a different operation", 409);
    if (existing.state === "committed") return existing;
    if (existing.state === "pending") throw new AppError("This operation is still processing. Retry shortly.", 409);
    throw new AppError(existing.failureReason || "This operation previously failed", 409);
  }

  const moved = postings.reduce((sum, p) => sum + (p.amount > 0n ? p.amount : 0n), 0n);
  let tx: LedgerTransactionDocument;
  try {
    [tx] = await LedgerTransaction.create([{
      reference: `LTX-${randomBytes(8).toString("hex").toUpperCase()}`,
      idempotencyKey: input.idempotencyKey, type: input.type, kind: first.kind, asset: first.asset,
      decimals: first.decimals, amount: toDecimal128(moved),
      postings: postings.map((p) => ({ accountId: p.accountId, bucket: p.bucket, amount: toDecimal128(p.amount) })),
      userIds: [...new Set([...(input.userIds ?? []), ...accounts.filter((a) => a.userId).map((a) => String(a.userId))]
        .map(String))].map((id) => new Types.ObjectId(id)),
      tableId: input.tableId ?? null, drawId: input.drawId ?? null, participantId: input.participantId ?? null,
      bidId: input.bidId ?? null, reversalOf: input.reversalOf ?? null, memo: input.memo ?? "",
      createdBy: input.createdBy ?? null, simulated: input.simulated ?? false,
    }], opts(session));
  } catch (error) {
    if ((error as { code?: number }).code === 11000 && !session) return post(input);
    throw error;
  }

  // One atomic update per account (an account may have postings in both
  // buckets). Debited accounts go first so a failed debit never leaves an
  // unbacked credit.
  const changes = new Map<string, Partial<Record<Bucket, Minor>>>();
  for (const p of postings) {
    const change = changes.get(String(p.accountId)) ?? {};
    change[p.bucket] = (change[p.bucket] ?? 0n) + p.amount;
    changes.set(String(p.accountId), change);
  }
  const ordered = [...changes.entries()].sort(([, a], [, b]) =>
    Number(Object.values(b).some((v) => v! < 0n)) - Number(Object.values(a).some((v) => v! < 0n)));
  const applied: Posting[] = [];
  for (const [accountId, change] of ordered) {
    const account = byId.get(accountId)!;
    const entries = Object.entries(change) as Array<[Bucket, Minor]>;
    const guard = Object.fromEntries(entries.filter(([, v]) => v < 0n && !account.allowNegative)
      .map(([bucket, v]) => [bucket, { $gte: toDecimal128(-v) }]));
    const result = await WalletAccount.updateOne(
      { _id: account._id, status: "active", pending: { $ne: tx._id }, ...guard },
      { $inc: Object.fromEntries(entries.map(([bucket, v]) => [bucket, toDecimal128(v)])), $push: { pending: tx._id } },
      opts(session),
    );
    if (!result.modifiedCount) {
      const short = entries.find(([, v]) => v < 0n)?.[0] ?? "available";
      const reason = short === "available" ? "Insufficient available balance" : "Insufficient reserved balance";
      if (session) throw new AppError(reason, 409);
      await revert(tx._id, applied, session);
      await LedgerTransaction.updateOne({ _id: tx._id, state: "pending" }, { $set: { state: "failed", failureReason: reason } });
      throw new AppError(reason, 409);
    }
    applied.push(...entries.map(([bucket, amount]) => ({ accountId: account._id, bucket, amount })));
  }

  const committed = await LedgerTransaction.findOneAndUpdate(
    { _id: tx._id, state: "pending" },
    { $set: { state: "committed", committedAt: new Date() } },
    { returnDocument: "after", ...opts(session) },
  );
  if (!committed) throw new AppError("Ledger commit lost", 500);
  await WalletAccount.updateMany({ _id: { $in: postings.map((p) => p.accountId) } }, { $pull: { pending: tx._id } }, opts(session));
  return committed;
}

// Reverses a committed journal with a new linked journal. History is never edited.
export async function compensate(txId: string, actorId: string, memo: string, session?: Session) {
  const original = await LedgerTransaction.findOne({ _id: txId, state: "committed" }).session(session ?? null);
  if (!original) throw new AppError("Committed ledger entry not found", 404);
  if (original.type === "COMPENSATION") throw new AppError("A compensation cannot itself be compensated", 409);
  return post({
    type: "COMPENSATION", idempotencyKey: `COMPENSATION:${original._id}`, memo,
    postings: original.postings.map((p) => ({ accountId: p.accountId, bucket: p.bucket as Bucket, amount: -fromDecimal128(p.amount) })),
    reversalOf: original._id, tableId: original.tableId, drawId: original.drawId,
    participantId: original.participantId, bidId: original.bidId, createdBy: actorId,
    simulated: original.simulated, session,
  });
}

// Rolls back journals interrupted mid-apply on a standalone server.
export async function recoverInterruptedJournals(olderThanMs = 60_000) {
  const stale = await LedgerTransaction.find({
    state: "pending", createdAt: { $lt: new Date(Date.now() - olderThanMs) },
  }).limit(100);
  for (const tx of stale) {
    await revert(tx._id, tx.postings.map((p) => ({
      accountId: p.accountId, bucket: p.bucket as Bucket, amount: fromDecimal128(p.amount),
    })), null);
    await LedgerTransaction.updateOne({ _id: tx._id, state: "pending" }, {
      $set: { state: "failed", failureReason: "Interrupted before commit; rolled back" },
    });
  }
  const leftovers = await WalletAccount.find({ "pending.0": { $exists: true } }).select("+pending");
  for (const account of leftovers) {
    const done = await LedgerTransaction.find({ _id: { $in: account.pending }, state: { $ne: "pending" } }).select("_id");
    if (done.length) await WalletAccount.updateOne({ _id: account._id }, { $pull: { pending: { $in: done.map((d) => d._id) } } });
  }
  return stale.length;
}

export interface ReconciliationRow {
  accountId: string; accountNumber: string; asset: string; ownerType: string; purpose: string;
  available: string; reserved: string; ledgerAvailable: string; ledgerReserved: string; balanced: boolean;
}

// Recomputes every projection from committed postings and checks that each
// asset's journal nets to zero (double-entry integrity).
export async function reconcile() {
  const sums = await LedgerTransaction.aggregate<{ _id: { accountId: Types.ObjectId; bucket: Bucket }; total: unknown }>([
    { $match: { state: "committed" } },
    { $unwind: "$postings" },
    { $group: { _id: { accountId: "$postings.accountId", bucket: "$postings.bucket" }, total: { $sum: "$postings.amount" } } },
  ]);
  const totals = new Map(sums.map((row) => [`${row._id.accountId}:${row._id.bucket}`, fromDecimal128(row.total)]));
  const accounts = await WalletAccount.find().select("+pending").lean();
  const assetNet = new Map<string, Minor>();
  const rows: ReconciliationRow[] = accounts.map((account) => {
    const ledgerAvailable = totals.get(`${account._id}:available`) ?? 0n;
    const ledgerReserved = totals.get(`${account._id}:reserved`) ?? 0n;
    const available = fromDecimal128(account.available);
    const reserved = fromDecimal128(account.reserved);
    assetNet.set(account.asset, (assetNet.get(account.asset) ?? 0n) + ledgerAvailable + ledgerReserved);
    return {
      accountId: String(account._id), accountNumber: account.accountNumber, asset: account.asset,
      ownerType: account.ownerType, purpose: account.purpose ?? "",
      available: formatMinor(available, account.decimals), reserved: formatMinor(reserved, account.decimals),
      ledgerAvailable: formatMinor(ledgerAvailable, account.decimals),
      ledgerReserved: formatMinor(ledgerReserved, account.decimals),
      balanced: (account.pending?.length ?? 0) > 0 || (available === ledgerAvailable && reserved === ledgerReserved),
    };
  });
  const assets = [...assetNet.entries()].map(([asset, net]) => ({ asset, net: net.toString(), balanced: net === 0n }));
  return {
    checkedAt: new Date().toISOString(),
    balanced: rows.every((r) => r.balanced) && assets.every((a) => a.balanced),
    accounts: rows.filter((r) => !r.balanced),
    accountsChecked: rows.length,
    assets,
  };
}

export function serializeTransaction(tx: LedgerTransactionDocument, viewerAccountIds?: Set<string>) {
  const own = viewerAccountIds
    ? tx.postings.filter((p) => viewerAccountIds.has(String(p.accountId)))
    : [];
  return {
    id: String(tx._id),
    reference: tx.reference,
    type: tx.type,
    kind: tx.kind,
    asset: tx.asset,
    amount: formatMinor(fromDecimal128(tx.amount), tx.decimals),
    // Net change to the viewer's own buckets (never other parties' accounts).
    availableChange: viewerAccountIds ? formatMinor(own.filter((p) => p.bucket === "available")
      .reduce((s, p) => s + fromDecimal128(p.amount), 0n), tx.decimals) : undefined,
    reservedChange: viewerAccountIds ? formatMinor(own.filter((p) => p.bucket === "reserved")
      .reduce((s, p) => s + fromDecimal128(p.amount), 0n), tx.decimals) : undefined,
    state: tx.state,
    memo: tx.memo ?? "",
    tableId: tx.tableId ? String(tx.tableId) : null,
    drawId: tx.drawId ? String(tx.drawId) : null,
    reversalOf: tx.reversalOf ? String(tx.reversalOf) : null,
    simulated: tx.simulated,
    createdAt: tx.createdAt.toISOString(),
    committedAt: tx.committedAt?.toISOString() ?? null,
  };
}

export function serializeAccount(account: WalletAccountDocument) {
  return {
    id: String(account._id),
    accountNumber: account.accountNumber,
    kind: account.kind,
    asset: account.asset,
    decimals: account.decimals,
    available: formatMinor(fromDecimal128(account.available), account.decimals),
    reserved: formatMinor(fromDecimal128(account.reserved), account.decimals),
    status: account.status,
    simulated: account.simulated,
  };
}
