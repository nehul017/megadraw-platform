import { cn } from "@/lib/cn";

const ballColors = ["#d4a955", "#4bcf96", "#8a63f2", "#f0705f", "#7fb0f5"];

export function ballColor(placement: number) {
  return ballColors[(Math.max(1, placement) - 1) % ballColors.length];
}

/** A numbered draw ball. The number is always a published placement. */
export function NumberBall({ placement, size = 48, className }: { placement: number; size?: number; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("lottery-ball shrink-0", className)}
      style={{ width: size, height: size, fontSize: size * (placement > 99 ? 0.22 : 0.32), "--ball": ballColor(placement) } as React.CSSProperties}
    >
      <span>{placement}</span>
    </span>
  );
}
