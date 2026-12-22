import { Crown } from "lucide-react";
import { cn } from "@/lib/cn";
import { DigitalChip } from "./digital-chip";
import { PlayerAvatar } from "./player-avatar";
import type { SeatView } from "./seats";

// Shows only a seat number and the first initial chosen by the platform;
// names, usernames and balances are never rendered on the public table.
export function CasinoPlayerSeat({ seat, compact = false }: { seat: SeatView; compact?: boolean }) {
  const label = seat.occupied
    ? `Seat ${seat.seatNumber}, occupied${seat.isYou ? " by you" : ""}${seat.hasBid ? ", bid placed" : ""}${seat.winnerRank ? `, winner ${seat.winnerRank}` : ""}`
    : `Seat ${seat.seatNumber}, empty`;
  return (
    <div
      role="listitem"
      aria-label={label}
      title={label}
      className={cn(
        "group relative flex flex-col items-center gap-1 transition-transform duration-300 hover:-translate-y-0.5",
        seat.winnerRank && "z-10",
      )}
    >
      {seat.occupied ? (
        <div className="relative">
          <PlayerAvatar
            initial={seat.initial}
            color={seat.avatarColor}
            size={compact ? "sm" : "md"}
            ring={seat.winnerRank ? "gold" : seat.isYou ? "accent" : null}
            className={cn(seat.winnerRank && "shadow-[0_0_24px_rgba(217,180,106,.75)]")}
          />
          {seat.hasBid && (
            <DigitalChip tone="gold" size={compact ? 14 : 18} className="absolute -right-1.5 -bottom-1" />
          )}
          {seat.winnerRank ? (
            <span className="absolute -top-3 left-1/2 flex -translate-x-1/2 items-center gap-0.5 rounded-full bg-gold px-1.5 text-[10px] font-extrabold text-[#1a1105] shadow-lg">
              <Crown className="size-2.5" />{seat.winnerRank}
            </span>
          ) : null}
        </div>
      ) : (
        <span
          aria-hidden
          className={cn(
            "grid place-items-center rounded-full border border-dashed border-gold/45 bg-black/50 text-[10px] text-paper/70 backdrop-blur-sm",
            compact ? "size-7" : "size-10",
          )}
        >
          {seat.seatNumber}
        </span>
      )}
      <span
        className={cn(
          "rounded-full px-1.5 text-[10px] leading-4 font-semibold whitespace-nowrap",
          seat.isYou ? "bg-cyan text-[#041214]" : seat.occupied ? "bg-black/55 text-paper" : "bg-black/40 text-paper/60",
          compact && "hidden sm:inline",
        )}
      >
        {seat.isYou ? "You" : seat.occupied ? `Seat ${seat.seatNumber}` : "Open"}
      </span>
    </div>
  );
}
