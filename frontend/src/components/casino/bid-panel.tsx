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

/** A felt betting pad: pick a chip, slide, step or type. Limits come from the table. */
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
  const unit = step || BigInt(1);
  const current = toMinor(value) ?? min;
  const issue = bidIssue(value, bidding);
  const clamp = (v: bigint) => (v < min ? min : v > max ? max : v);
  const nudge = (direction: 1 | -1) => onChange(fromMinor(clamp(current + BigInt(direction) * unit)));
  const span = max - min;
  const steps = Number(span / unit);
  const position = Number((clamp(current) - min) / unit);
  const presets = Array.from(
    new Set([min, min + (span / BigInt(4) / unit) * unit, min + (span / BigInt(2) / unit) * unit, max]),
  ).filter((v) => v >= min && v <= max);
  const insufficient = available !== undefined && toMinor(available) !== null && current > toMinor(available)!;
  const stepper = "grid size-14 shrink-0 place-items-center rounded-lg border border-gold/45 bg-black/50 text-gold-bright transition hover:border-gold-bright disabled:opacity-40";

  return (
    <div className={cn("room-felt rounded-xl border border-gold/45 p-4 shadow-[inset_0_0_50px_rgb(0_0_0/45%)] sm:p-5", className)}>
      <div role="group" aria-label="Quick amounts" className="flex justify-between gap-1">
        {presets.map((preset, i) => {
          const amount = fromMinor(preset);
          const picked = preset === current;
          return (
            <button key={amount} type="button" disabled={disabled} aria-pressed={picked} onClick={() => onChange(amount)}
              className={cn("flex min-w-0 flex-1 flex-col items-center gap-1 rounded-lg py-1 text-sm font-bold transition duration-300 hover:-translate-y-1",
                picked ? "-translate-y-1.5 text-gold-bright" : "text-paper/75 hover:text-paper")}>
              <DigitalChip size={62} tone={presetTones[i % presetTones.length]} value={compactCredits(amount)}
                className={cn("h-auto w-full max-w-[3.9rem] rounded-full", picked && "ring-2 ring-gold-bright ring-offset-2 ring-offset-black/60")} />
              {preset === min ? "Lowest" : preset === max ? "Highest" : credits(amount)}
            </button>
          );
        })}
      </div>

      <label htmlFor={id} className="mt-5 block text-center font-semibold">Bid amount (demo credits)</label>
      <div className="mt-2 flex items-center gap-2">
        <button type="button" aria-label="Decrease bid" disabled={disabled || current <= min} onClick={() => nudge(-1)} className={stepper}>
          <Minus className="size-5" />
        </button>
        <input
          id={id}
          inputMode="decimal"
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value.replace(/[^\d.]/g, ""))}
          aria-invalid={Boolean(issue)}
          aria-describedby={`${id}-hint`}
          className="h-14 min-w-0 flex-1 rounded-lg border border-gold/50 bg-black/60 text-center text-3xl font-extrabold text-gold-bright focus:border-gold-bright"
        />
        <button type="button" aria-label="Increase bid" disabled={disabled || current >= max} onClick={() => nudge(1)} className={stepper}>
          <Plus className="size-5" />
        </button>
      </div>
      {steps > 1 && (
        <input type="range" min={0} max={steps} step={1} value={position} disabled={disabled} aria-label="Slide to set your bid"
          aria-valuetext={`${credits(fromMinor(clamp(current)))} demo credits`}
          onChange={(e) => onChange(fromMinor(min + BigInt(e.target.value) * unit))}
          className="mt-4 h-8 w-full accent-gold" />
      )}
      <p id={`${id}-hint`} className={cn("mt-2 text-center text-[0.9375rem]", issue || insufficient ? "font-semibold text-[#ffc2bc]" : "text-paper/80")} role={issue ? "alert" : undefined}>
        {issue ?? (insufficient ? "Your available demo credits are not enough for this bid." :
          `Between ${credits(bidding.minBid)} and ${credits(bidding.maxBid)}, in steps of ${credits(bidding.increment)}. Up to ${bidding.maxBidsPerUser} bid${bidding.maxBidsPerUser === 1 ? "" : "s"} per player.`)}
      </p>
    </div>
  );
}
