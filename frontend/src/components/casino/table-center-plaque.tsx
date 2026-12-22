import { Countdown } from "@/components/ui/countdown";
import { cn } from "@/lib/cn";
import { credits } from "@/types/finance";
import type { TableStatus } from "@/types/table";

export interface CasinoTableInfo {
  name: string;
  status: TableStatus;
  participantCount: number;
  capacity: number;
  closesAt?: string | null;
  drawAt?: string | null;
  estimatedPool?: string | null;
  drawState?: "idle" | "drawing" | "revealed";
}

const statusText: Record<TableStatus, string> = {
  draft: "Draft",
  upcoming: "Opening soon",
  open: "Open to join",
  almost_full: "Almost full",
  full: "Table full",
  closed: "Joining closed",
  drawing: "Drawing now!",
  completed: "Winners announced",
  cancelled: "Cancelled",
};

// A slim brass-edged plaque on the felt. The room header already carries the
// name, so this shows only what changes: state, clock and the estimated pot.
export function TableCenterPlaque({ info, compact = false }: { info: CasinoTableInfo; compact?: boolean }) {
  const live = info.status === "open" || info.status === "almost_full";
  const countdownTarget =
    info.status === "upcoming" || live ? info.closesAt : info.status === "full" || info.status === "closed" ? info.drawAt : null;
  const pool = info.estimatedPool && Number(info.estimatedPool) > 0 ? info.estimatedPool : null;
  return (
    <div
      className={cn(
        "pointer-events-none flex items-center gap-3 rounded-lg border border-gold/50 bg-[#070c09]/90 font-bold whitespace-nowrap shadow-[0_8px_30px_rgb(0_0_0/50%)]",
        compact ? "px-3 py-1.5 text-xs" : "px-4 py-2 text-sm",
      )}
    >
      <p className={cn("flex items-center gap-1.5", live ? "text-accent" : "text-gold-bright")}>
        {live && <span className="pulse-dot" />}
        {info.drawState === "drawing" ? "Drawing" : info.drawState === "revealed" ? "Winners revealed" : statusText[info.status]}
      </p>
      {countdownTarget && !compact ? <Countdown target={countdownTarget} compact className="text-gold-bright" /> : null}
      {pool ? (
        <span title="Estimated demo-credit pool before deduction. Not a finalised payout.">
          Est. pot <strong className="text-gold-bright">{credits(pool)}</strong>
        </span>
      ) : null}
    </div>
  );
}
