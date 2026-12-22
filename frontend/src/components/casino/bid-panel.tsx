"use client";

import { Minus, Plus } from "lucide-react";
import { useId } from "react";
import { cn } from "@/lib/cn";
import { fromMinor, toMinor } from "@/lib/payout";
import { credits, type TableEconomy } from "@/types/finance";
import { DigitalChip, compactCredits, type ChipTone } from "./digital-chip";

export function bidIssue(amount: string, bidding: TableEconomy["bidding"]) {
  const value = toMinor(amount);
  const min = toMinor(bidding.minBid)!;
  const max = toMinor(bidding.maxBid)!;
  const step = toMinor(bidding.increment)!;
  if (value === null) return "Enter an amount with at most two decimals";
  if (value < min) return `Minimum bid is ${credits(bidding.minBid)}`;
  if (value > max) return `Maximum bid is ${credits(bidding.maxBid)}`;
  if (step > BigInt(0) && (value - min) % step !== BigInt(0)) return `Bids move in steps of ${credits(bidding.increment)} from the minimum`;
  return null;
}

const presetTones: ChipTone[] = ["emerald", "cyan", "violet", "gold"];

export function BidPanel({
  bidding,
  value,
  onChange,
  available,
  disabled,
  className,
}: {
  bidding: TableEconomy["bidding"];
  value: string;
  onChange: (value: string) => void;
  /** Available internal-credit balance, for the affordability hint. */
  available?: string;
  disabled?: boolean;
  className?: string;
}) {
  const id = useId();
  const min = toMinor(bidding.minBid)!;
  const max = toMinor(bidding.maxBid)!;
  const step = toMinor(bidding.increment)!;
  const current = toMinor(value) ?? min;
  const issue = bidIssue(value, bidding);
  const clamp = (v: bigint) => (v < min ? min : v > max ? max : v);
  const nudge = (direction: 1 | -1) => onChange(fromMinor(clamp(current + BigInt(direction) * (step || BigInt(1)))));
  const span = max - min;
  const presets = Array.from(
    new Set([min, min + (span / BigInt(4) / (step || BigInt(1))) * step, min + (span / BigInt(2) / (step || BigInt(1))) * step, max]),
  ).filter((v) => v >= min && v <= max);
  const insufficient = available !== undefined && toMinor(available) !== null && current > toMinor(available)!;

  return (
    <div className={cn("space-y-3", className)}>
      <label htmlFor={id} className="type-label text-mist">Bid amount (demo credits)</label>
      <div className="flex items-center gap-2">
        <button type="button" aria-label="Decrease bid" disabled={disabled || current <= min}
          onClick={() => nudge(-1)}
          className="grid size-11 place-items-center rounded-xl border border-line bg-ink-2 text-paper hover:border-gold/50 disabled:opacity-40">
          <Minus className="size-4" />
        </button>
        <input
          id={id}
          inputMode="decimal"
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value.replace(/[^\d.]/g, ""))}
          aria-invalid={Boolean(issue)}
          aria-describedby={`${id}-hint`}
          className="h-11 min-w-0 flex-1 rounded-xl border border-gold/40 bg-ink-2 text-center type-money text-lg text-gold outline-none focus:border-gold focus:ring-2 focus:ring-gold/25"
        />
        <button type="button" aria-label="Increase bid" disabled={disabled || current >= max}
          onClick={() => nudge(1)}
          className="grid size-11 place-items-center rounded-xl border border-line bg-ink-2 text-paper hover:border-gold/50 disabled:opacity-40">
          <Plus className="size-4" />
        </button>
      </div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Quick amounts">
        {presets.map((preset, i) => {
          const amount = fromMinor(preset);
          return (
            <button key={amount} type="button" disabled={disabled} onClick={() => onChange(amount)}
              className={cn(
                "flex items-center gap-1.5 rounded-full border py-1 pr-3 pl-1 text-xs font-semibold transition",
                preset === current ? "border-gold bg-gold/15 text-gold" : "border-line text-mist hover:border-gold/40 hover:text-paper",
              )}>
              <DigitalChip size={22} tone={presetTones[i % presetTones.length]} value={compactCredits(amount)} />
              {credits(amount)}
            </button>
          );
        })}
      </div>
      <p id={`${id}-hint`} className={cn("text-xs", issue || insufficient ? "text-[#fca5a5]" : "text-mist")} role={issue ? "alert" : undefined}>
        {issue ?? (insufficient ? "Your available demo credits are not enough for this bid." :
          `Between ${credits(bidding.minBid)} and ${credits(bidding.maxBid)}, in steps of ${credits(bidding.increment)}. Up to ${bidding.maxBidsPerUser} bid${bidding.maxBidsPerUser === 1 ? "" : "s"} per player.`)}
      </p>
    </div>
  );
}
