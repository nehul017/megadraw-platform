import type { Request, Response } from "express";
import { Types } from "mongoose";
import { lockedMoneyFlags, getPlatformSettings } from "../models/platform-settings.model";
import { PrizeAllocation } from "../models/prize-allocation.model";
import { Settlement } from "../models/settlement.model";
import { Table } from "../models/table.model";
import { listMyBids, listTableBids, placeBid } from "../services/bid.service";
import { listTableVersions } from "../services/admin.service";
import { reconcile } from "../services/ledger.service";
import { serializeAllocation, serializeSettlement, settleDraw } from "../services/payout.service";
import { transactionsSupported } from "../services/table.service";
import {
  allocateCredits, confirmSimulatedTransfer, getWallets, grantDemoCredits, listCryptoTransfers, listLedger,
  listMyTransactions, reverseTransaction, simulateCryptoDeposit, walletOverview, walletPolicy,
} from "../services/wallet.service";
import { AppError } from "../utils/app-error";

const body = <T>(req: Request) => req.validated?.body as T;
const params = <T>(req: Request) => req.validated?.params as T;
const query = <T>(req: Request) => (req.validated?.query ?? {}) as T;
const actor = (req: Request) => {
  if (!req.user) throw new AppError("Authentication required", 401);
  return req.user.id;
};

// ---------- member ----------

export async function myWallets(req: Request, res: Response) {
  res.json({ success: true, data: await getWallets(actor(req)) });
}

export async function claimDemoCredits(req: Request, res: Response) {
  const transaction = await grantDemoCredits(req, actor(req));
  res.status(201).json({ success: true, data: { transaction } });
}

export async function myTransactions(req: Request, res: Response) {
  res.json({ success: true, data: await listMyTransactions(actor(req), query(req)) });
}

export async function myBids(req: Request, res: Response) {
  res.json({ success: true, data: { items: await listMyBids(actor(req)) } });
}

export async function myAllocations(req: Request, res: Response) {
  const items = await PrizeAllocation.find({ userId: actor(req) }).sort({ createdAt: -1 }).limit(100);
  res.json({ success: true, data: { items: items.map((a) => serializeAllocation(a)) } });
}

export async function placeBidHandler(req: Request, res: Response) {
  const { slug } = params<{ slug: string }>(req);
  const bid = await placeBid(req, slug, actor(req), body(req));
  res.status(201).json({ success: true, data: { bid } });
}

// ---------- staff ----------

export async function adminWalletOverview(_req: Request, res: Response) {
  res.json({ success: true, data: await walletOverview() });
}

export async function adminReconciliation(_req: Request, res: Response) {
  res.json({ success: true, data: await reconcile() });
}

export async function adminAllocateCredits(req: Request, res: Response) {
  const transaction = await allocateCredits(req, actor(req), body(req));
  res.status(201).json({ success: true, data: { transaction } });
}

export async function adminLedger(req: Request, res: Response) {
  res.json({ success: true, data: await listLedger(query(req)) });
}

export async function adminReverse(req: Request, res: Response) {
  const { id } = params<{ id: string }>(req);
  const { reason } = body<{ reason: string }>(req);
  const transaction = await reverseTransaction(req, actor(req), id, reason);
  res.status(201).json({ success: true, data: { transaction } });
}

export async function adminPayouts(_req: Request, res: Response) {
  const settlements = await Settlement.find().sort({ createdAt: -1 }).limit(50);
  const tables = await Table.find({ _id: { $in: settlements.map((s) => s.tableId) } }).select("name");
  const names = new Map(tables.map((t) => [String(t._id), t.name]));
  res.json({ success: true, data: {
    settlements: settlements.map((s) => ({ ...serializeSettlement(s), tableName: names.get(String(s.tableId)) ?? "Table" })),
    policy: walletPolicy(),
  } });
}

export async function adminPayoutDetail(req: Request, res: Response) {
  const { id } = params<{ id: string }>(req);
  const [settlement, allocations] = await Promise.all([
    Settlement.findOne({ drawId: new Types.ObjectId(id) }),
    PrizeAllocation.find({ drawId: new Types.ObjectId(id) }).sort({ winnerNumber: 1 }),
  ]);
  res.json({ success: true, data: {
    settlement: settlement ? serializeSettlement(settlement) : null,
    allocations: allocations.map((a) => serializeAllocation(a, true)),
  } });
}

export async function adminSettle(req: Request, res: Response) {
  const { id } = params<{ id: string }>(req);
  const settlement = await settleDraw(id);
  res.json({ success: true, data: { settlement: settlement ? serializeSettlement(settlement) : null } });
}

export async function adminTableBids(req: Request, res: Response) {
  const { id } = params<{ id: string }>(req);
  res.json({ success: true, data: await listTableBids(id, query(req)) });
}

export async function adminTableVersions(req: Request, res: Response) {
  const { id } = params<{ id: string }>(req);
  res.json({ success: true, data: { versions: await listTableVersions(id) } });
}

export async function adminCompliance(_req: Request, res: Response) {
  const settings = await getPlatformSettings();
  res.json({ success: true, data: {
    moneyFlags: lockedMoneyFlags,
    wallet: walletPolicy(),
    replicaSet: await transactionsSupported(),
    controls: {
      minAge: settings.minAge,
      ageVerification: "self-declaration",
      identityVerification: "not_integrated",
      jurisdictionsAllowed: settings.jurisdictionsAllowed,
      jurisdictionsBlocked: settings.jurisdictionsBlocked,
      requireEmailVerification: settings.requireEmailVerification,
      participationBreaks: true,
    },
    prerequisites: [
      { key: "legal_review", label: "Jurisdiction-specific legal and licensing review", done: false },
      { key: "age_verification", label: "Independent age verification provider", done: false },
      { key: "kyc_aml", label: "KYC / AML provider integration", done: false },
      { key: "payments", label: "Approved payment / custody provider", done: false },
      { key: "geo", label: "Geo-location enforcement", done: false },
      { key: "rg_limits", label: "Deposit and loss limits", done: false },
    ],
  } });
}

export async function adminCryptoTransfers(_req: Request, res: Response) {
  res.json({ success: true, data: { items: await listCryptoTransfers() } });
}

export async function adminSimulateDeposit(req: Request, res: Response) {
  const transfer = await simulateCryptoDeposit(req, actor(req), body(req));
  res.status(201).json({ success: true, data: { transfer } });
}

export async function adminConfirmTransfer(req: Request, res: Response) {
  const { id } = params<{ id: string }>(req);
  const { confirmations } = body<{ confirmations: number }>(req);
  const transfer = await confirmSimulatedTransfer(req, actor(req), id, confirmations);
  res.json({ success: true, data: { transfer } });
}
