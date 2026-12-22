import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";

/** Seats at a glance: one pip per seat for small tables, a rail for large ones. */
export function SeatMeter({ taken, capacity, className }: { taken: number; capacity: number; className?: string }) {
  const left = Math.max(0, capacity - taken);
  return (
    <div className={className}>
      <div aria-hidden className="flex h-2.5 gap-1">
        {capacity <= 24 ? Array.from({ length: capacity }, (_, i) => (
          <span key={i} className={cn("flex-1 rounded-full", i < taken ? "bg-(--room) shadow-[0_0_10px_var(--room)]" : "bg-white/22")} />
        )) : (
          <span className="relative flex-1 overflow-hidden rounded-full bg-white/22">
            <span className="absolute inset-y-0 left-0 rounded-full bg-(--room)" style={{ width: `${Math.min(100, (taken / Math.max(1, capacity)) * 100)}%` }} />
          </span>
        )}
      </div>
      <p className="mt-2 flex justify-between gap-3 text-[0.9375rem]">
        <span className="font-bold">{formatNumber(taken)} of {formatNumber(capacity)} seats taken</span>
        <span className="text-paper/70">{left ? `${formatNumber(left)} left` : "Full"}</span>
      </p>
    </div>
  );
}
