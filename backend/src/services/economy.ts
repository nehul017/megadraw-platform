import { INTERNAL_DECIMALS } from "../models/wallet-account.model";
import { AppError } from "../utils/app-error";
import { formatMinor, fromDecimal128, percentToBps, toDecimal128, toMinor } from "../utils/money";
import { defaultTiers, hasEconomy, payoutIssues, type Tier } from "./payout.service";

export const MAX_CREDITS = 1_000_000;

export interface EconomyInput {
  joiningFee?: string;
  bidding?: {
    enabled?: boolean;
    minBid?: string;
    maxBid?: string;
    defaultBid?: string;
    increment?: string;
    maxBidsPerUser?: number;
    deadline?: string | null;
  };
  payout?: {
    deductionPercent?: number;
    deductionLabel?: string;
    tiers?: Array<{ fromRank: number; toRank: number; percent: number; label?: string }>;
  };
  winnerSelection?: "uniform_csprng";
  tiePolicy?: "unique_positions";
  publication?: "manual_after_verification";
}

const credits = (value: string | undefined) => toMinor(value ?? "0", INTERNAL_DECIMALS);
const limit = toMinor(String(MAX_CREDITS), INTERNAL_DECIMALS);

// Validates admin input and returns the stored (minor-unit, basis-point) form.
export function normalizeEconomy(
  input: EconomyInput | undefined,
  context: { winnerCount: number; closesAt: Date; current?: unknown },
) {
  const joiningFee = credits(input?.joiningFee);
  if (joiningFee > limit) throw new AppError(`Joining fee cannot exceed ${MAX_CREDITS} credits`, 400);
  const bidding = input?.bidding ?? {};
  const enabled = Boolean(bidding.enabled);
  const minBid = enabled ? credits(bidding.minBid) : 0n;
  const maxBid = enabled ? credits(bidding.maxBid) : 0n;
  const defaultBid = enabled ? credits(bidding.defaultBid ?? bidding.minBid) : 0n;
  const increment = enabled ? credits(bidding.increment) : 0n;
  const deadline = enabled && bidding.deadline ? new Date(bidding.deadline) : null;
  if (enabled) {
    if (minBid <= 0n) throw new AppError("Minimum bid must be greater than zero", 400);
    if (maxBid < minBid) throw new AppError("Maximum bid must be at least the minimum bid", 400);
    if (maxBid > limit) throw new AppError(`Maximum bid cannot exceed ${MAX_CREDITS} credits`, 400);
    if (defaultBid < minBid || defaultBid > maxBid) throw new AppError("Default bid must be between the minimum and maximum", 400);
    if (increment > 0n && ((defaultBid - minBid) % increment !== 0n || (maxBid - minBid) % increment !== 0n)) {
      throw new AppError("Default and maximum bids must be reachable from the minimum in whole increments", 400);
    }
    if (deadline && (!Number.isFinite(deadline.getTime()) || deadline > context.closesAt)) {
      throw new AppError("The bid deadline must be on or before registration closes", 400);
    }
  }
  const payout = input?.payout ?? {};
  const deductionBps = percentToBps(payout.deductionPercent ?? 0);
  if (deductionBps < 0 || deductionBps > 3000) throw new AppError("Approved deductions must be between 0% and 30%", 400);
  const tiers: Tier[] = payout.tiers?.length
    ? payout.tiers.map((t) => ({ fromRank: t.fromRank, toRank: t.toRank, bps: percentToBps(t.percent), label: t.label?.trim() ?? "" }))
    : defaultTiers(context.winnerCount);
  const issues = payoutIssues(tiers, context.winnerCount);
  if (issues.length) throw new AppError("Payout configuration is invalid", 400, issues.map((message) => ({ path: "economy.payout.tiers", message })));
  return {
    currency: "DEMO_CREDIT" as const,
    joiningFee: toDecimal128(joiningFee),
    bidding: {
      enabled, minBid: toDecimal128(minBid), maxBid: toDecimal128(maxBid), defaultBid: toDecimal128(defaultBid),
      increment: toDecimal128(increment), maxBidsPerUser: enabled ? bidding.maxBidsPerUser ?? 1 : 1, deadline,
    },
    payout: { deductionBps, deductionLabel: payout.deductionLabel?.trim() ?? "", tiers },
    winnerSelection: input?.winnerSelection ?? "uniform_csprng",
    tiePolicy: input?.tiePolicy ?? "unique_positions",
    publication: input?.publication ?? "manual_after_verification",
  };
}

type StoredEconomy = {
  currency?: string | null;
  joiningFee?: unknown;
  bidding?: {
    enabled?: boolean | null; minBid?: unknown; maxBid?: unknown; defaultBid?: unknown;
    increment?: unknown; maxBidsPerUser?: number | null; deadline?: Date | null;
  } | null;
  payout?: { deductionBps?: number | null; deductionLabel?: string | null; tiers?: Tier[] | null } | null;
  winnerSelection?: string | null;
  tiePolicy?: string | null;
  publication?: string | null;
} | null | undefined;

const fmt = (value: unknown) => formatMinor(fromDecimal128(value), INTERNAL_DECIMALS);

export function publicEconomy(economy: StoredEconomy, winnerCount: number) {
  const tiers = economy?.payout?.tiers?.length ? economy.payout.tiers : defaultTiers(winnerCount);
  return {
    currency: economy?.currency ?? "DEMO_CREDIT",
    enabled: hasEconomy(economy),
    joiningFee: fmt(economy?.joiningFee),
    bidding: {
      enabled: Boolean(economy?.bidding?.enabled),
      minBid: fmt(economy?.bidding?.minBid),
      maxBid: fmt(economy?.bidding?.maxBid),
      defaultBid: fmt(economy?.bidding?.defaultBid),
      increment: fmt(economy?.bidding?.increment),
      maxBidsPerUser: economy?.bidding?.maxBidsPerUser ?? 1,
      deadline: economy?.bidding?.deadline?.toISOString() ?? null,
    },
    payout: {
      deductionPercent: (economy?.payout?.deductionBps ?? 0) / 100,
      deductionLabel: economy?.payout?.deductionLabel || "Platform deduction",
      tiers: tiers.map((t) => ({ fromRank: t.fromRank, toRank: t.toRank, percent: t.bps / 100, label: t.label ?? "" })),
    },
    winnerSelection: economy?.winnerSelection ?? "uniform_csprng",
    tiePolicy: economy?.tiePolicy ?? "unique_positions",
    publication: economy?.publication ?? "manual_after_verification",
  };
}

export type PublicEconomy = ReturnType<typeof publicEconomy>;
