import { cn } from "@/lib/cn";

const tones = {
  emerald: "from-accent to-[#12b386]",
  violet: "from-accent-2 to-[#6a3fe0]",
  gold: "from-gold to-[#d6ac56]",
  rose: "from-[#f87171] to-[#dc2626]",
} as const;

export type ProgressTone = keyof typeof tones;

export function ProgressBar({
  value,
  max = 100,
  tone = "emerald",
  className,
  showLabel = false,
}: {
  value: number;
  max?: number;
  tone?: ProgressTone;
  className?: string;
  showLabel?: boolean;
}) {
  const safeMax = max > 0 ? max : 1;
  const pct = Math.min(100, Math.max(0, (value / safeMax) * 100));

  return (
    <div className={cn("w-full", className)}>
      <div className="h-2 w-full overflow-hidden rounded-full bg-white/5">
        <div
          className={cn(
            "relative h-full rounded-full bg-gradient-to-r transition-all duration-700 ease-out",
            tones[tone],
          )}
          style={{ width: `${pct}%` }}
        >
          <span className="shimmer absolute inset-0 rounded-full opacity-40" />
        </div>
      </div>
      {showLabel ? (
        <p className="mt-1.5 text-xs text-mist">
          {value} / {max} · {Math.round(pct)}%
        </p>
      ) : null}
    </div>
  );
}
