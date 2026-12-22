"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";

function diffParts(target: number) {
  const delta = Math.max(0, target - Date.now());
  const totalSeconds = Math.floor(delta / 1000);
  return {
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
    complete: delta === 0,
  };
}

const pad = (value: number) => value.toString().padStart(2, "0");

type Parts = ReturnType<typeof diffParts>;

const flapSizes = {
  sm: "h-9 min-w-9 px-1.5 text-lg",
  md: "h-13 min-w-0 px-1 text-2xl sm:h-14 sm:text-3xl",
  lg: "h-16 min-w-0 px-1 text-3xl sm:h-20 sm:text-5xl",
} as const;

/** Split-flap panel. Remounting the digits on change plays the flip. */
export function FlapUnit({ value, label, size = "md" }: { value: string; label: string; size?: keyof typeof flapSizes }) {
  return (
    <div className="min-w-0 text-center">
      <div className={cn("flap grid place-items-center tabular-nums", flapSizes[size])}>
        <span key={value} className="flap-digit leading-none">{value}</span>
      </div>
      <p className={cn("mt-1.5 font-semibold text-mist", size === "sm" ? "text-[11px]" : "text-xs sm:text-[0.8125rem]")}>{label}</p>
    </div>
  );
}

export function Countdown({
  target,
  compact = false,
  size = "md",
  className,
}: {
  target: string | Date;
  compact?: boolean;
  size?: keyof typeof flapSizes;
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

  if (parts?.complete) {
    return <span className={cn("font-bold text-accent", className)}>Starting now</span>;
  }

  if (compact) {
    return (
      <span
        className={cn("font-bold tabular-nums", className)}
        aria-busy={!parts || undefined}
        aria-label={parts ? undefined : "Loading countdown"}
      >
        {parts ? `${parts.days > 0 ? `${parts.days}d ` : ""}${pad(parts.hours)}:${pad(parts.minutes)}:${pad(parts.seconds)}` : "--:--:--"}
      </span>
    );
  }

  const units: Array<[string, number | undefined]> = [
    ["Days", parts?.days], ["Hours", parts?.hours], ["Min", parts?.minutes], ["Sec", parts?.seconds],
  ];
  return (
    <div
      className={cn("grid grid-cols-4 gap-2", className)}
      role="timer"
      aria-busy={!parts || undefined}
      aria-label={parts ? "Time remaining" : "Loading countdown"}
    >
      {units.map(([label, value]) => (
        <FlapUnit key={label} label={label} value={value === undefined ? "--" : pad(value)} size={size} />
      ))}
    </div>
  );
}
