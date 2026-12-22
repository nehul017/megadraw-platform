import { Types } from "mongoose";
import { AppError } from "./app-error";

// Every amount is an integer count of an asset's minor units (credit cents,
// satoshi, wei). Arithmetic uses BigInt; storage uses Decimal128 so 18-decimal
// assets never lose precision and MongoDB can $inc and compare them atomically.

export type Minor = bigint;
const decimalPattern = /^(\d{1,24})(?:\.(\d{1,18}))?$/;

export function toMinor(value: string | number, decimals: number): Minor {
  const text = typeof value === "number" ? value.toFixed(decimals) : value.trim();
  const match = decimalPattern.exec(text);
  if (!match) throw new AppError("Invalid amount", 400);
  const fraction = match[2] ?? "";
  if (fraction.length > decimals) throw new AppError(`Amount supports at most ${decimals} decimal places`, 400);
  return BigInt(match[1] + fraction.padEnd(decimals, "0"));
}

export function formatMinor(amount: Minor, decimals: number) {
  const negative = amount < 0n;
  const digits = (negative ? -amount : amount).toString().padStart(decimals + 1, "0");
  const whole = digits.slice(0, digits.length - decimals);
  const fraction = decimals ? `.${digits.slice(-decimals)}` : "";
  return `${negative ? "-" : ""}${whole}${fraction}`;
}

export function toDecimal128(amount: Minor) {
  return Types.Decimal128.fromString(amount.toString());
}

export function fromDecimal128(value: unknown): Minor {
  if (value === null || value === undefined) return 0n;
  const text = value.toString();
  if (!/^-?\d+$/.test(text)) throw new Error(`Non-integer ledger amount ${text}`);
  return BigInt(text);
}

export const BPS_TOTAL = 10_000n;

// Percentages are entered with at most two decimals and stored as basis points.
export function percentToBps(percent: number) {
  const bps = Math.round(percent * 100);
  if (!Number.isFinite(percent) || Math.abs(percent * 100 - bps) > 1e-6) {
    throw new AppError("Percentages support at most two decimal places", 400);
  }
  return bps;
}

export function bpsOf(amount: Minor, bps: number | bigint): Minor {
  return (amount * BigInt(bps)) / BPS_TOTAL;
}
