import type { ApiSuccess } from "@/types/api";
import type {
  CryptoAssetInfo, LedgerTransaction, MemberBid, Paginated, PrizeAllocation, Settlement, WalletPolicy, Wallets,
} from "@/types/finance";
import type { PublicTable } from "@/types/table";
import { apiRequest } from "./api";

function qs(params: Record<string, string | number | undefined>) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") search.set(key, String(value));
  }
  const str = search.toString();
  return str ? `?${str}` : "";
}

export function newIdempotencyKey() {
  return crypto.randomUUID().replace(/-/g, "");
}

// ---------- member ----------

export async function getWallets() {
  return (await apiRequest<ApiSuccess<Wallets>>("/me/wallets", { session: true })).data;
}

export async function claimDemoCredits() {
  return (await apiRequest<ApiSuccess<{ transaction: LedgerTransaction }>>("/me/wallets/internal/demo-grant", { method: "POST" })).data.transaction;
}

export async function getMyTransactions(options: { page?: number; kind?: "internal" | "crypto"; type?: string } = {}) {
  return (await apiRequest<ApiSuccess<Paginated<LedgerTransaction>>>(`/me/transactions${qs(options)}`, { session: true })).data;
}

export async function getMyBids() {
  return (await apiRequest<ApiSuccess<{ items: MemberBid[] }>>("/me/bids", { session: true })).data.items;
}

export async function getMyAllocations() {
  return (await apiRequest<ApiSuccess<{ items: PrizeAllocation[] }>>("/me/allocations", { session: true })).data.items;
}

export async function joinTableWithStake(slug: string, input: { bidAmount?: string; idempotencyKey: string }) {
  const response = await apiRequest<ApiSuccess<{ table: PublicTable }>>(`/tables/${encodeURIComponent(slug)}/join`, {
    method: "POST", body: JSON.stringify(input),
  });
  return response.data.table;
}

export async function placeBid(slug: string, input: { amount: string; idempotencyKey: string }) {
  return (await apiRequest<ApiSuccess<{ bid: MemberBid }>>(`/tables/${encodeURIComponent(slug)}/bids`, {
    method: "POST", body: JSON.stringify(input),
  })).data.bid;
}

// ---------- staff ----------

export interface ReconciliationReport {
  checkedAt: string;
  balanced: boolean;
  accountsChecked: number;
  accounts: Array<{ accountId: string; accountNumber: string; asset: string; available: string; ledgerAvailable: string; reserved: string; ledgerReserved: string }>;
  assets: Array<{ asset: string; net: string; balanced: boolean }>;
}

export interface WalletOverview {
  policy: WalletPolicy;
  balances: Array<{ kind: string; asset: string; ownerType: string; accounts: number; available: string; reserved: string }>;
  activity30d: Array<{ type: string; count: number }>;
  crypto: { providerConnected: boolean; pendingTransfers: number; assets: Array<CryptoAssetInfo & { displayEnabled: boolean }> };
  reconciliation: ReconciliationReport;
}

export async function getWalletOverview() {
  return (await apiRequest<ApiSuccess<WalletOverview>>("/admin/wallets", { session: true })).data;
}

export async function getLedger(options: { page?: number; type?: string; kind?: string; userId?: string; tableId?: string; state?: string } = {}) {
  return (await apiRequest<ApiSuccess<Paginated<LedgerTransaction> & { types: string[] }>>(`/admin/transactions${qs(options)}`, { session: true })).data;
}

export async function allocateCredits(input: { userId: string; amount: string; reason: string; idempotencyKey: string }) {
  return (await apiRequest<ApiSuccess<{ transaction: LedgerTransaction }>>("/admin/wallets/credits", {
    method: "POST", body: JSON.stringify(input),
  })).data.transaction;
}

export async function reverseTransaction(id: string, reason: string) {
  return (await apiRequest<ApiSuccess<{ transaction: LedgerTransaction }>>(`/admin/transactions/${id}/reverse`, {
    method: "POST", body: JSON.stringify({ reason }),
  })).data.transaction;
}

export async function getPayouts() {
  return (await apiRequest<ApiSuccess<{ settlements: Settlement[]; policy: WalletPolicy }>>("/admin/payouts", { session: true })).data;
}

export async function getPayoutDetail(drawId: string) {
  return (await apiRequest<ApiSuccess<{ settlement: Settlement | null; allocations: PrizeAllocation[] }>>(
    `/admin/payouts/draws/${drawId}`, { session: true })).data;
}

export async function settleDraw(drawId: string) {
  return (await apiRequest<ApiSuccess<{ settlement: Settlement | null }>>(`/admin/payouts/draws/${drawId}/settle`, { method: "POST" })).data.settlement;
}

export interface AdminBid extends MemberBid { userId: string; participantId: string }

export async function getTableBids(tableId: string, page = 1) {
  return (await apiRequest<ApiSuccess<Paginated<AdminBid> & { totals: Array<{ status: string; count: number; amount: string }> }>>(
    `/admin/tables/${tableId}/bids${qs({ page })}`, { session: true })).data;
}

export interface TableVersion {
  version: number;
  changedBy: string | null;
  changedFields: string[];
  financialLocked: boolean;
  snapshot: PublicTable;
  createdAt: string;
}

export async function getTableVersions(tableId: string) {
  return (await apiRequest<ApiSuccess<{ versions: TableVersion[] }>>(`/admin/tables/${tableId}/versions`, { session: true })).data.versions;
}

export interface ComplianceReport {
  moneyFlags: Record<string, boolean>;
  wallet: WalletPolicy;
  replicaSet: boolean;
  controls: {
    minAge: number; ageVerification: string; identityVerification: string;
    jurisdictionsAllowed: string[]; jurisdictionsBlocked: string[];
    requireEmailVerification: boolean; participationBreaks: boolean;
  };
  prerequisites: Array<{ key: string; label: string; done: boolean }>;
}

export async function getCompliance() {
  return (await apiRequest<ApiSuccess<ComplianceReport>>("/admin/compliance", { session: true })).data;
}

export interface CryptoTransfer {
  id: string; reference: string; userId: string; asset: string; network: string; direction: string; amount: string;
  provider: string; providerReference: string; confirmations: number; requiredConfirmations: number;
  status: "pending" | "confirmed" | "failed"; simulated: boolean; createdAt: string;
}

export async function getCryptoTransfers() {
  return (await apiRequest<ApiSuccess<{ items: CryptoTransfer[] }>>("/admin/crypto/transfers", { session: true })).data.items;
}

export async function simulateDeposit(input: { userId: string; asset: string; amount: string }) {
  return (await apiRequest<ApiSuccess<{ transfer: CryptoTransfer }>>("/admin/crypto/simulate-deposit", {
    method: "POST", body: JSON.stringify(input),
  })).data.transfer;
}

export async function confirmTransfer(id: string, confirmations: number) {
  return (await apiRequest<ApiSuccess<{ transfer: CryptoTransfer }>>(`/admin/crypto/transfers/${id}/confirm`, {
    method: "POST", body: JSON.stringify({ confirmations }),
  })).data.transfer;
}
