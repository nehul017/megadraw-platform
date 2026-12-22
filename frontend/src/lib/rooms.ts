import type { TableCategory, TableTheme } from "@/types/finance";
import type { PublicTable } from "@/types/table";

// Each table theme is staged as a room with its own artwork and light colour
// (see [data-room] in globals.css). Artwork is decorative and never shows
// people, balances or results.
export const roomArt: Record<TableTheme, string> = {
  emerald: "/art/rooms/emerald.webp",
  crimson: "/art/rooms/crimson.webp",
  gold: "/art/rooms/gold.webp",
  midnight: "/art/rooms/midnight.webp",
  royal: "/art/rooms/royal.webp",
};

export const categoryLabels: Record<TableCategory, string> = {
  classic: "Classic table",
  high_roller: "High roller",
  vip: "VIP table",
  community: "Community table",
  special: "Special event",
};

export function roomOf(table: Pick<PublicTable, "theme">): TableTheme {
  return table.theme && table.theme in roomArt ? table.theme : "emerald";
}

export function feeOf(table: PublicTable) {
  const economy = table.economy?.enabled ? table.economy : null;
  return economy && Number(economy.joiningFee) > 0 ? economy.joiningFee : null;
}

export function bidsOf(table: PublicTable) {
  return table.economy?.enabled && table.economy.bidding.enabled ? table.economy.bidding : null;
}

export function isFull(table: PublicTable) {
  return table.status === "full" || table.currentParticipants >= table.maxParticipants;
}

export function isJoinable(table: PublicTable) {
  return table.registrationOpen && (table.status === "open" || table.status === "almost_full") && !isFull(table);
}

/** Tables you can sit at come first, then the featured ones. */
export function floorOrder(tables: PublicTable[]) {
  return [...tables].sort((a, b) =>
    Number(isJoinable(b)) - Number(isJoinable(a)) || Number(b.featured ?? false) - Number(a.featured ?? false));
}

/** The one call to action a table card should show for its current state. */
export function tableAction(table: PublicTable) {
  if (isJoinable(table)) return { label: "Join table", primary: true };
  if (table.status === "drawing") return { label: "View table live", primary: true };
  return { label: "View table", primary: false };
}
