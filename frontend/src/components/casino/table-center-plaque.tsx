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

export function TableCenterPlaque({ info, compact = false }: { info: CasinoTableInfo; compact?: boolean }) {
  const live = info.status === "open" || info.status === "almost_full";
  const countdownTarget =
    info.status === "upcoming" || live ? info.closesAt : info.status === "full" || info.status === "closed" ? info.drawAt : null;
  return (
    <div
      className={cn(
        "pointer-events-none flex flex-col items-center rounded-2xl border border-gold/35 bg-[#05140e]/72 text-center shadow-[0_10px_40px_rgba(0,0,0,.45)] backdrop-blur-md",
        compact ? "gap-0.5 px-3 py-1.5" : "gap-1 px-5 py-2.5",
      )}
    >
      <p className={cn("flex items-center gap-1.5 whitespace-nowrap type-label", live ? "text-accent" : "text-gold")}>
        {live && <span className="pulse-dot relative inline-block size-1.5 rounded-full bg-accent" />}
        {info.drawState === "drawing" ? "Drawing" : info.drawState === "revealed" ? "Winners revealed" : statusText[info.status]}
      </p>
      <p className={cn("max-w-[14rem] truncate font-semibold text-paper", compact ? "text-xs" : "text-sm sm:text-base")}>
        {info.name}
      </p>
      <div className={cn("flex items-center gap-3 text-mist", compact ? "text-[10px]" : "text-xs")}>
        <span className="tabular-nums">
          <strong className="text-paper">{info.participantCount}</strong>/{info.capacity} seats
        </span>
        {info.estimatedPool && Number(info.estimatedPool) > 0 ? (
          <span className="tabular-nums" title="Estimated demo-credit pool before deduction. Not a finalised payout.">
            Est. pool <strong className="text-gold">{credits(info.estimatedPool)}</strong>
          </span>
        ) : null}
      </div>
      {countdownTarget && !compact ? <Countdown target={countdownTarget} compact className="text-xs text-paper" /> : null}
    </div>
  );
}
