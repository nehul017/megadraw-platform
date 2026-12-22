export type TableShape = "circle" | "oval" | "poker" | "vip" | "themed";
export type TableTheme = "emerald" | "royal" | "midnight" | "gold" | "crimson";
export type TableCategory = "classic" | "high_roller" | "vip" | "community" | "special";

export interface PayoutTier {
  fromRank: number;
  toRank: number;
  percent: number;
  label?: string;
}

export interface TableEconomy {
  currency: "DEMO_CREDIT";
  enabled: boolean;
  joiningFee: string;
  bidding: {
    enabled: boolean;
    minBid: string;
    maxBid: string;
    defaultBid: string;
    increment: string;
    maxBidsPerUser: number;
    deadline: string | null;
  };
  payout: { deductionPercent: number; deductionLabel: string; tiers: PayoutTier[] };
  winnerSelection: "uniform_csprng";
  tiePolicy: "unique_positions";
  publication: "manual_after_verification";
}

export interface EconomyStats {
  currency: "DEMO_CREDIT";
  estimated: true;
  joiningFeesReserved: string;
  bidsReserved: string;
  estimatedPool: string;
  bidCount: number;
}

export interface Membership {
  seatNumber: number;
  joinedAt: string;
  joiningFee: string;
  bids: Array<{ id: string; reference: string; amount: string; status: BidStatus }>;
}

export type BidStatus = "reserved" | "captured" | "released";

export interface PrizeAllocation {
  id: string;
  drawId: string;
  tableId: string;
  winnerNumber: number;
  winnerReference: string;
  tier: string;
  tierPercent: number;
  sharePercent: number;
  amount: string;
  currency: string;
  status: "calculated" | "credited_demo";
  verificationRef: string;
  createdAt: string;
  userId?: string;
}

export interface Settlement {
  id: string;
  drawId: string;
  tableId: string;
  tableName?: string;
  status: "processing" | "completed";
  currency: string;
  grossPool: string;
  deduction: string;
  deductionPercent: number;
  distributable: string;
  allocated: string;
  roundingRemainder: string;
  capturedEntries: number;
  releasedEntries: number;
  verificationHash: string;
  completedAt: string | null;
}

export interface WalletAccount {
  id: string;
  accountNumber: string;
  kind: "internal" | "crypto";
  asset: string;
  decimals: number;
  available: string;
  reserved: string;
  status: "active" | "frozen";
  simulated: boolean;
}

export interface CryptoAssetInfo {
  key: string;
  symbol: string;
  name: string;
  network: string;
  decimals: number;
  provider: string;
  requiredConfirmations: number;
}

export interface WalletPolicy {
  demoCreditsEnabled: boolean;
  demoGrantAmount: string;
  simulatedCryptoEnabled: boolean;
  conversionEnabled: boolean;
  cryptoDepositsEnabled: boolean;
  cryptoWithdrawalsEnabled: boolean;
  cryptoParticipationEnabled: boolean;
  realMoneyPayoutsEnabled: boolean;
}

export interface Wallets {
  internal: WalletAccount;
  crypto: Array<{ asset: CryptoAssetInfo; account: WalletAccount }>;
  policy: WalletPolicy;
}

export const ledgerTypeLabels: Record<string, string> = {
  DEMO_CREDIT_GRANT: "Demo credit grant",
  ADMIN_CREDIT_ALLOCATION: "Credit allocation",
  JOIN_FEE_RESERVE: "Joining fee reserved",
  JOIN_FEE_RELEASE: "Joining fee returned",
  JOIN_FEE_CAPTURE: "Joining fee to prize pool",
  BID_RESERVE: "Bid reserved",
  BID_RELEASE: "Bid returned",
  BID_CAPTURE: "Bid to prize pool",
  PLATFORM_DEDUCTION: "Approved deduction",
  PRIZE_ALLOCATION: "Demo prize credited",
  ROUNDING_REMAINDER: "Rounding remainder",
  POOL_REFUND: "Pool refund",
  CRYPTO_DEPOSIT_SIMULATED: "Simulated crypto deposit",
  COMPENSATION: "Compensating entry",
};

export interface LedgerTransaction {
  id: string;
  reference: string;
  type: string;
  kind: "internal" | "crypto";
  asset: string;
  amount: string;
  availableChange?: string;
  reservedChange?: string;
  state: "pending" | "committed" | "failed";
  memo: string;
  tableId: string | null;
  drawId: string | null;
  reversalOf: string | null;
  simulated: boolean;
  createdAt: string;
  committedAt: string | null;
  userIds?: string[];
  createdBy?: string | null;
}

export interface MemberBid {
  id: string;
  reference: string;
  tableId: string;
  tableName: string;
  tableSlug: string;
  sequence: number;
  amount: string;
  currency: string;
  status: BidStatus;
  createdAt: string;
}

export interface Paginated<T> {
  items: T[];
  pagination: { page: number; pageSize: number; total: number; pages: number };
}

export function credits(value: string | number) {
  const n = typeof value === "number" ? value : Number(value);
  return new Intl.NumberFormat("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
}

export function assetAmount(value: string, symbol: string) {
  const [whole, fraction = ""] = value.split(".");
  const trimmed = fraction.replace(/0+$/, "");
  const grouped = new Intl.NumberFormat("en-GB").format(BigInt(whole.replace("-", "") || "0"));
  return `${value.startsWith("-") ? "-" : ""}${grouped}${trimmed ? `.${trimmed}` : ""} ${symbol}`;
}
