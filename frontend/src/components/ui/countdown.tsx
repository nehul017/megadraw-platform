"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";

function diffParts(target: number) {
  const now = Date.now();
  const delta = Math.max(0, target - now);
  const totalSeconds = Math.floor(delta / 1000);
  return {
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
    complete: delta === 0,
  };
}

function pad(value: number) {
  return value.toString().padStart(2, "0");
}

type Parts = ReturnType<typeof diffParts>;

export function Countdown({
  target,
  compact = false,
  className,
}: {
  target: string | Date;
  compact?: boolean;
  className?: string;
}) {
  const targetMs = new Date(target).getTime();
  // Defer time-based values until after mount so SSR and hydration match.
  const [parts, setParts] = useState<Parts | null>(null);

  useEffect(() => {
    const tick = () => setParts(diffParts(targetMs));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [targetMs]);

  if (!parts) {
    if (compact) {
      return (
        <span
          className={cn(
            "font-display text-sm tracking-wide text-paper tabular-nums",
            className,
          )}
          aria-busy="true"
          aria-label="Loading countdown"
        >
          --:--:--
        </span>
      );
    }
    return (
      <div
        className={cn("grid grid-cols-4 gap-2", className)}
        aria-busy="true"
        aria-label="Loading countdown"
      >
        {["Days", "Hours", "Minutes", "Seconds"].map((label) => (
          <div
            key={label}
            className="min-w-0 rounded-2xl border border-gold/30 bg-black/40 px-1 py-3 text-center shadow-[inset_0_1px_0_rgb(255_255_255/6%)] backdrop-blur"
          >
            <p className="font-display text-3xl font-semibold text-gold-bright tabular-nums">
              --
            </p>
            <p className="mt-1 text-[11px] font-bold uppercase tracking-[0.06em] text-mist">
              {label}
            </p>
          </div>
        ))}
      </div>
    );
  }

  if (parts.complete) {
    return (
      <span className={cn("text-sm uppercase tracking-[0.18em] text-accent", className)}>
        Starting now
      </span>
    );
  }

  if (compact) {
    return (
      <span className={cn("font-display text-sm tracking-wide text-paper", className)}>
        {parts.days > 0 ? `${parts.days}d ` : ""}
        {pad(parts.hours)}:{pad(parts.minutes)}:{pad(parts.seconds)}
      </span>
    );
  }

  const items: Array<{ label: string; value: number }> = [
    { label: "Days", value: parts.days },
    { label: "Hours", value: parts.hours },
    { label: "Minutes", value: parts.minutes },
    { label: "Seconds", value: parts.seconds },
  ];

  return (
    <div className={cn("grid grid-cols-4 gap-2", className)}>
      {items.map((item) => (
        <div
          key={item.label}
          className="min-w-0 rounded-2xl border border-gold/30 bg-black/40 px-1 py-3 text-center shadow-[inset_0_1px_0_rgb(255_255_255/6%)] backdrop-blur"
        >
          <p className="font-display text-3xl font-semibold text-gold-bright tabular-nums">
            {pad(item.value)}
          </p>
          <p className="mt-1 text-[11px] font-bold uppercase tracking-[0.06em] text-mist">
            {item.label}
          </p>
        </div>
      ))}
    </div>
  );
}