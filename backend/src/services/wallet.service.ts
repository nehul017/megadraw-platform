import { randomBytes } from "node:crypto";
import type { Request } from "express";
import { Types } from "mongoose";
import { demoCreditsEnabled, env, simulatedCryptoEnabled } from "../config/env";
import { CryptoAsset, ensureCryptoAssets } from "../models/crypto-asset.model";
import { CryptoTransaction } from "../models/crypto-transaction.model";
import { LedgerTransaction, ledgerTypes, type LedgerType } from "../models/ledger-transaction.model";
import { lockedMoneyFlags } from "../models/platform-settings.model";
import { User } from "../models/user.model";
import { INTERNAL_ASSET, INTERNAL_DECIMALS, WalletAccount, type WalletKind } from "../models/wallet-account.model";
import { AppError } from "../utils/app-error";
import { formatMinor, fromDecimal128, toDecimal128, toMinor } from "../utils/money";
import { recordAudit } from "./audit.service";
import { compensate, post, reconcile, serializeAccount, serializeTransaction, systemAccount, userAccount } from "./ledger.service";
import { notify } from "./notify.service";

const GRANT_CEILING = 5_000n * 100n;

export function walletPolicy() {
  return {
    demoCreditsEnabled,
    demoGrantAmount: formatMinor(BigInt(env.DEMO_CREDIT_GRANT) * 100n, INTERNAL_DECIMALS),
    simulatedCryptoEnabled,
    conversionEnabled: false,
    cryptoDepositsEnabled: lockedMoneyFlags.allowDeposits,
    cryptoWithdrawalsEnabled: lockedMoneyFlags.allowWithdrawals,
    cryptoParticipationEnabled: lockedMoneyFlags.allowPaidEntry,
    realMoneyPayoutsEnabled: lockedMoneyFlags.allowPayouts,
  };
}

export async function getWallets(userId: string) {
  await ensureCryptoAssets();
  const internal = await userAccount(userId, "internal", INTERNAL_ASSET);
  const assets = await CryptoAsset.find({ displayEnabled: true }).sort({ symbol: 1, network: 1 });
  const crypto = await Promise.all(assets.map(async (asset) => ({
    asset: { key: asset.key, symbol: asset.symbol, name: asset.name, network: asset.network, decimals: asset.decimals,
      provider: asset.provider, requiredConfirmations: asset.requiredConfirmations },
    account: serializeAccount(await userAccount(userId, "crypto", asset.key)),
  })));
  return { internal: serializeAccount(internal), crypto, policy: walletPolicy() };
}

export async function grantDemoCredits(req: Request, userId: string) {
  if (!demoCreditsEnabled) throw new AppError("Demo credits are not available", 403);
  const account = await userAccount(userId, "internal", INTERNAL_ASSET);
  if (fromDecimal128(account.available) + fromDecimal128(account.reserved) >= GRANT_CEILING) {
    throw new AppError("Your demo balance is already above the top-up limit", 409);
  }
  const issuance = await systemAccount("internal", INTERNAL_ASSET, "DEMO_ISSUANCE", null, true);
  const amount = BigInt(env.DEMO_CREDIT_GRANT) * 100n;
  const day = new Date().toISOString().slice(0, 10);
  const existing = await LedgerTransaction.exists({ idempotencyKey: `DEMO_GRANT:${userId}:${day}`, state: "committed" });
  if (existing) throw new AppError("You already claimed today's demo credits", 409);
  const tx = await post({
    type: "DEMO_CREDIT_GRANT", idempotencyKey: `DEMO_GRANT:${userId}:${day}`,
    memo: "Daily demo credits (no monetary value)",
    postings: [
      { accountId: issuance._id, bucket: "available", amount: -amount },
      { accountId: account._id, bucket: "available", amount },
    ],
  });
  await recordAudit({ actorId: userId, action: "wallet.demo_grant", entityType: "ledger", entityId: String(tx._id), req });
  return serializeTransaction(tx, new Set([String(account._id)]));
}

export async function listMyTransactions(userId: string, options: {
  kind?: WalletKind; type?: LedgerType; page?: number; pageSize?: number;
}) {
  const accounts = await WalletAccount.find({ ownerType: "user", userId }).select("_id kind");
  const ids = accounts.filter((a) => !options.kind || a.kind === options.kind).map((a) => a._id);
  const filter: Record<string, unknown> = { "postings.accountId": { $in: ids }, state: "committed" };
  if (options.type) filter.type = options.type;
  const page = options.page ?? 1;
  const pageSize = options.pageSize ?? 20;
  const [items, total] = await Promise.all([
    LedgerTransaction.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * pageSize).limit(pageSize),
    LedgerTransaction.countDocuments(filter),
  ]);
  const own = new Set(accounts.map((a) => String(a._id)));
  return {
    items: items.map((tx) => serializeTransaction(tx, own)),
    pagination: { page, pageSize, total, pages: Math.ceil(total / pageSize) },
  };
}

// ---------- staff ----------

export async function allocateCredits(req: Request, actorId: string, input: {
  userId: string; amount: string; reason: string; idempotencyKey: string;
}) {
  if (!demoCreditsEnabled) throw new AppError("Demo credits are not available", 403);
  const user = await User.findById(input.userId).select("role isActive");
  if (!user || user.role !== "user") throw new AppError("Credits can only be allocated to member accounts", 404);
  const amount = toMinor(input.amount, INTERNAL_DECIMALS);
  if (amount <= 0n || amount > 100_000n * 100n) throw new AppError("Allocate between 0.01 and 100,000 credits", 400);
  const issuance = await systemAccount("internal", INTERNAL_ASSET, "DEMO_ISSUANCE", null, true);
  const account = await userAccount(input.userId, "internal", INTERNAL_ASSET);
  const tx = await post({
    type: "ADMIN_CREDIT_ALLOCATION", idempotencyKey: `ALLOCATE:${actorId}:${input.idempotencyKey}`,
    memo: input.reason, createdBy: actorId,
    postings: [
      { accountId: issuance._id, bucket: "available", amount: -amount },
      { accountId: account._id, bucket: "available", amount },
    ],
  });
  await recordAudit({
    actorId, action: "wallet.credit_allocation", entityType: "ledger", entityId: String(tx._id), req,
    metadata: { userId: input.userId, amount: input.amount, reason: input.reason },
  });
  await notify(input.userId, "system", "Demo credits added", `${formatMinor(amount, 2)} demo credits were added to your internal wallet.`, "/dashboard/wallet/internal")
    .catch(() => undefined);
  return serializeTransaction(tx);
}

export async function reverseTransaction(req: Request, actorId: string, txId: string, reason: string) {
  if (!Types.ObjectId.isValid(txId)) throw new AppError("Invalid transaction id", 400);
  const original = await LedgerTransaction.findById(txId);
  if (!original) throw new AppError("Transaction not found", 404);
  // Draw-linked flows are reversed only by their own lifecycle (refund/settlement).
  if (!["DEMO_CREDIT_GRANT", "ADMIN_CREDIT_ALLOCATION", "CRYPTO_DEPOSIT_SIMULATED"].includes(original.type)) {
    throw new AppError("This transaction type cannot be reversed manually", 409);
  }
  const tx = await compensate(txId, actorId, reason);
  await recordAudit({ actorId, action: "wallet.compensation", entityType: "ledger", entityId: String(tx._id), req, metadata: { reversalOf: txId, reason } });
  return serializeTransaction(tx);
}

export async function listLedger(options: {
  page?: number; pageSize?: number; type?: LedgerType; kind?: WalletKind; userId?: string; tableId?: string; state?: string;
}) {
  const filter: Record<string, unknown> = {};
  if (options.type) filter.type = options.type;
  if (options.kind) filter.kind = options.kind;
  if (options.userId) filter.userIds = new Types.ObjectId(options.userId);
  if (options.tableId) filter.tableId = new Types.ObjectId(options.tableId);
  if (options.state) filter.state = options.state;
  const page = options.page ?? 1;
  const pageSize = options.pageSize ?? 25;
  const [items, total] = await Promise.all([
    LedgerTransaction.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * pageSize).limit(pageSize),
    LedgerTransaction.countDocuments(filter),
  ]);
  return {
    items: items.map((tx) => ({ ...serializeTransaction(tx), userIds: tx.userIds.map(String), createdBy: tx.createdBy ? String(tx.createdBy) : null })),
    pagination: { page, pageSize, total, pages: Math.ceil(total / pageSize) },
    types: ledgerTypes,
  };
}

export async function walletOverview() {
  await ensureCryptoAssets();
  const totals = await WalletAccount.aggregate<{ _id: { kind: string; asset: string; ownerType: string }; available: unknown; reserved: unknown; accounts: number; decimals: number }>([
    { $group: { _id: { kind: "$kind", asset: "$asset", ownerType: "$ownerType" }, available: { $sum: "$available" },
      reserved: { $sum: "$reserved" }, accounts: { $sum: 1 }, decimals: { $first: "$decimals" } } },
    { $sort: { "_id.kind": 1, "_id.asset": 1, "_id.ownerType": 1 } },
  ]);
  const [byType, assets, cryptoPending, reconciliation] = await Promise.all([
    LedgerTransaction.aggregate<{ _id: string; count: number }>([
      { $match: { state: "committed", createdAt: { $gte: new Date(Date.now() - 30 * 86_400_000) } } },
      { $group: { _id: "$type", count: { $sum: 1 } } }, { $sort: { count: -1 } },
    ]),
    CryptoAsset.find().sort({ symbol: 1, network: 1 }),
    CryptoTransaction.countDocuments({ status: "pending" }),
    reconcile(),
  ]);
  return {
    policy: walletPolicy(),
    balances: totals.map((row) => ({
      kind: row._id.kind, asset: row._id.asset, ownerType: row._id.ownerType, accounts: row.accounts,
      available: formatMinor(fromDecimal128(row.available), row.decimals),
      reserved: formatMinor(fromDecimal128(row.reserved), row.decimals),
    })),
    activity30d: byType.map((row) => ({ type: row._id, count: row.count })),
    crypto: {
      providerConnected: false,
      pendingTransfers: cryptoPending,
      assets: assets.map((a) => ({ key: a.key, symbol: a.symbol, name: a.name, network: a.network, decimals: a.decimals,
        provider: a.provider, requiredConfirmations: a.requiredConfirmations, displayEnabled: a.displayEnabled })),
    },
    reconciliation,
  };
}

// ---------- simulated crypto provider (non-production only) ----------

function requireSimulation() {
  if (!simulatedCryptoEnabled) throw new AppError("Simulated crypto transfers are disabled in production", 403);
}

export async function simulateCryptoDeposit(req: Request, actorId: string, input: { userId: string; asset: string; amount: string }) {
  requireSimulation();
  const asset = await CryptoAsset.findOne({ key: input.asset });
  if (!asset) throw new AppError("Unknown crypto asset", 404);
  const user = await User.findById(input.userId).select("role");
  if (!user || user.role !== "user") throw new AppError("Member account not found", 404);
  const amount = toMinor(input.amount, asset.decimals);
  if (amount <= 0n) throw new AppError("Amount must be positive", 400);
  const account = await userAccount(input.userId, "crypto", asset.key);
  const transfer = await CryptoTransaction.create({
    reference: `CTX-${randomBytes(6).toString("hex").toUpperCase()}`, userId: input.userId, accountId: account._id,
    asset: asset.key, network: asset.network, direction: "deposit", amount: toDecimal128(amount), decimals: asset.decimals,
    provider: "simulated", providerReference: `SIM-${randomBytes(16).toString("hex")}`,
    requiredConfirmations: asset.requiredConfirmations, simulated: true, createdBy: actorId,
  });
  await recordAudit({ actorId, action: "crypto.simulated_deposit", entityType: "crypto_transaction", entityId: transfer.id, req,
    metadata: { userId: input.userId, asset: asset.key, amount: input.amount } });
  return serializeCryptoTransfer(transfer);
}

export async function confirmSimulatedTransfer(req: Request, actorId: string, id: string, confirmations: number) {
  requireSimulation();
  const transfer = await CryptoTransaction.findOneAndUpdate(
    { _id: id, status: "pending", simulated: true },
    { $inc: { confirmations } }, { returnDocument: "after" },
  );
  if (!transfer) throw new AppError("Pending simulated transfer not found", 404);
  if (transfer.confirmations < transfer.requiredConfirmations) return serializeCryptoTransfer(transfer);
  const clearing = await systemAccount("crypto", transfer.asset, "SIMULATED_PROVIDER_CLEARING", null, true);
  const amount = fromDecimal128(transfer.amount);
  const tx = await post({
    type: "CRYPTO_DEPOSIT_SIMULATED", idempotencyKey: `CRYPTO_DEPOSIT:${transfer.provider}:${transfer.providerReference}`,
    memo: `Simulated ${transfer.asset} deposit (no real funds)`, simulated: true, createdBy: actorId,
    postings: [
      { accountId: clearing._id, bucket: "available", amount: -amount },
      { accountId: transfer.accountId, bucket: "available", amount },
    ],
  });
  const done = await CryptoTransaction.findOneAndUpdate({ _id: transfer._id, status: "pending" },
    { $set: { status: "confirmed", ledgerTxId: tx._id } }, { returnDocument: "after" });
  await recordAudit({ actorId, action: "crypto.simulated_confirmed", entityType: "crypto_transaction", entityId: id, req });
  return serializeCryptoTransfer(done ?? transfer);
}

export async function listCryptoTransfers(filter: { userId?: string } = {}) {
  const items = await CryptoTransaction.find(filter.userId ? { userId: filter.userId } : {}).sort({ createdAt: -1 }).limit(100);
  return items.map(serializeCryptoTransfer);
}

type Transfer = NonNullable<Awaited<ReturnType<typeof CryptoTransaction.findOne>>>;
function serializeCryptoTransfer(t: Transfer) {
  return {
    id: String(t._id), reference: t.reference, userId: String(t.userId), asset: t.asset, network: t.network,
    direction: t.direction, amount: formatMinor(fromDecimal128(t.amount), t.decimals), provider: t.provider,
    providerReference: t.providerReference, confirmations: t.confirmations, requiredConfirmations: t.requiredConfirmations,
    status: t.status, simulated: t.simulated, createdAt: t.createdAt.toISOString(),
  };
}
