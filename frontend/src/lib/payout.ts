import type { PayoutTier } from "@/types/finance";

// Client-side mirror of the backend payout arithmetic, used only for previews.
// Final amounts always come from the server settlement.

const DECIMALS = 2;
const SCALE = BigInt(10 ** DECIMALS);
const BPS_TOTAL = BigInt(10_000);

export function toMinor(value: string): bigint | null {
  const match = /^(\d{1,12})(?:\.(\d{1,2}))?$/.exec(value.trim());
  if (!match) return null;
  return BigInt(match[1]) * SCALE + BigInt((match[2] ?? "").padEnd(DECIMALS, "0") || "0");
}

export function fromMinor(value: bigint) {
  const negative = value < BigInt(0);
  const abs = negative ? -value : value;
  const whole = abs / SCALE;
  const fraction = (abs % SCALE).toString().padStart(DECIMALS, "0");
  return `${negative ? "-" : ""}${whole}.${fraction}`;
}

export function percentToBps(percent: number) {
  return Math.round(percent * 100);
}

export function payoutIssues(tiers: PayoutTier[], winnerCount: number) {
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
    if (!(tier.percent > 0)) issues.push(`Tier ${tier.fromRank}-${tier.toRank} needs a positive percentage`);
    if (!/^\d+(\.\d{1,2})?$/.test(String(tier.percent))) issues.push(`Tier ${tier.fromRank}-${tier.toRank} allows at most two decimals`);
    expected = Math.max(expected, tier.toRank + 1);
  }
  if (expected - 1 !== winnerCount) {
    issues.push(expected - 1 < winnerCount
      ? `Winners ${expected}-${winnerCount} are not assigned to a tier`
      : `Tiers cover ${expected - 1} winners but the table has ${winnerCount}`);
  }
  const total = sorted.reduce((sum, tier) => sum + percentToBps(tier.percent), 0);
  if (total !== 10_000) issues.push(`Payout tiers total ${(total / 100).toFixed(2)}%; they must total exactly 100%`);
  return issues;
}

export interface PreviewLine { winnerNumber: number; tierLabel: string; percent: number; amount: string }

export function previewAllocation(pool: string, deductionPercent: number, tiers: PayoutTier[], winnerCount: number) {
  const minor = toMinor(pool);
  if (minor === null || payoutIssues(tiers, winnerCount).length) return null;
  const deduction = (minor * BigInt(percentToBps(deductionPercent))) / BPS_TOTAL;
  const distributable = minor - deduction;
  const lines: PreviewLine[] = [];
  for (const tier of [...tiers].sort((a, b) => a.fromRank - b.fromRank)) {
    const winners = BigInt(tier.toRank - tier.fromRank + 1);
    const each = (distributable * BigInt(percentToBps(tier.percent))) / BPS_TOTAL / winners;
    for (let rank = tier.fromRank; rank <= tier.toRank; rank += 1) {
      lines.push({
        winnerNumber: rank,
        tierLabel: tier.label || (tier.fromRank === tier.toRank ? `Winner ${tier.fromRank}` : `Winners ${tier.fromRank}-${tier.toRank}`),
        percent: tier.percent / Number(winners),
        amount: fromMinor(each),
      });
    }
  }
  const allocated = lines.reduce((sum, line) => sum + (toMinor(line.amount) ?? BigInt(0)), BigInt(0));
  return {
    pool: fromMinor(minor),
    deduction: fromMinor(deduction),
    distributable: fromMinor(distributable),
    remainder: fromMinor(distributable - allocated),
    lines,
  };
}

export function estimatedPool(joiningFee: string, participants: number, averageBid = "0", bidders = 0) {
  const fee = toMinor(joiningFee) ?? BigInt(0);
  const bid = toMinor(averageBid) ?? BigInt(0);
  return fromMinor(fee * BigInt(participants) + bid * BigInt(bidders));
}
