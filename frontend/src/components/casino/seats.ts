import type { TableShape, TableTheme } from "@/types/finance";
import type { PublicParticipant } from "@/types/table";

export interface SeatView {
  seatNumber: number;
  occupied: boolean;
  initial?: string;
  avatarColor?: string;
  hasBid?: boolean;
  isYou?: boolean;
  winnerRank?: number | null;
}

// Table footprint in scene units (x = long axis, z = short axis).
export const tableGeometry: Record<TableShape, { rx: number; rz: number; stadium: boolean }> = {
  circle: { rx: 2.7, rz: 2.7, stadium: false },
  oval: { rx: 3.7, rz: 2.3, stadium: false },
  poker: { rx: 3.8, rz: 2.1, stadium: true },
  vip: { rx: 3.9, rz: 2.45, stadium: false },
  themed: { rx: 2.8, rz: 2.8, stadium: false },
};

export const themeColors: Record<TableTheme, { felt: string; feltDeep: string; glow: string; chip: string; leather: string }> = {
  emerald: { felt: "#0f7a50", feltDeep: "#053a25", glow: "#4bcf96", chip: "#1f9d6a", leather: "#1c2a22" },
  royal: { felt: "#4a2a8c", feltDeep: "#1d0f3d", glow: "#ad8bff", chip: "#6b41dd", leather: "#24183f" },
  midnight: { felt: "#1a468f", feltDeep: "#081a3c", glow: "#7fb0f5", chip: "#2f68c4", leather: "#141f38" },
  gold: { felt: "#15543c", feltDeep: "#07251a", glow: "#e9bf69", chip: "#c3923c", leather: "#2b2013" },
  crimson: { felt: "#8f1d31", feltDeep: "#3d0912", glow: "#f0705f", chip: "#b92f3f", leather: "#3d1016" },
};

export const avatarColors: Record<string, string> = {
  emerald: "#4bcf96", violet: "#a283ff", gold: "#e9bf69", slate: "#aab3a6", sky: "#7fb0f5",
};

export function visibleSeatCount(capacity: number, compact: boolean) {
  return Math.min(capacity, compact ? 8 : 12);
}

export function buildSeats(
  capacity: number,
  participants: PublicParticipant[] | null | undefined,
  options: { compact?: boolean; you?: number | null; winners?: Map<number, number> } = {},
): SeatView[] {
  const count = visibleSeatCount(capacity, options.compact ?? false);
  return Array.from({ length: count }, (_, index) => {
    const seatNumber = index + 1;
    const participant = participants?.[index];
    return {
      seatNumber,
      occupied: Boolean(participant),
      initial: participant?.displayInitial,
      avatarColor: participant?.avatarColor,
      hasBid: participant?.hasBid,
      isYou: options.you === seatNumber,
      winnerRank: options.winners?.get(seatNumber) ?? null,
    };
  });
}

// Normalized (-1..1) seat positions around the rim, starting at the dealer-facing
// bottom centre and running clockwise. Stadium tables seat along the straights.
export function seatPoint(index: number, count: number, shape: TableShape) {
  const angle = Math.PI / 2 + (index / count) * Math.PI * 2;
  let x = Math.cos(angle);
  let y = Math.sin(angle);
  if (tableGeometry[shape].stadium) {
    // Square up the long sides a little so seats sit on the straight rail.
    x = Math.sign(x) * Math.min(1, Math.abs(x) * 1.18);
    y = Math.sign(y) * Math.pow(Math.abs(y), 0.82);
  }
  return { x, y };
}
