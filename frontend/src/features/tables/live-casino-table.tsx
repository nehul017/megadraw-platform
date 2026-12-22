"use client";

import { CasinoTable3D } from "@/components/casino/casino-table-3d";
import { useTableSocket } from "@/hooks/useTableSocket";
import type { PublicParticipant, PublicTable } from "@/types/table";

// Live wrapper: the socket supplies only aggregate counts, status and the
// estimated pool. Seat avatars come from the anonymised participant list.
export function LiveCasinoTable({
  table,
  participants,
  estimatedPool,
  yourSeat,
  revealed,
}: {
  table: PublicTable;
  participants: PublicParticipant[] | null;
  estimatedPool?: string | null;
  yourSeat?: number | null;
  revealed?: boolean;
}) {
  const snapshot = useTableSocket(table.visibility === "unlisted" ? null : table.id);
  const status = snapshot?.status ?? table.status;
  const count = snapshot?.currentParticipants ?? table.currentParticipants;
  return (
    <CasinoTable3D
      shape={table.shape ?? "oval"}
      theme={table.theme ?? "emerald"}
      capacity={snapshot?.maxParticipants ?? table.maxParticipants}
      participants={participants}
      yourSeat={yourSeat}
      info={{
        name: table.name,
        status,
        participantCount: count,
        capacity: snapshot?.maxParticipants ?? table.maxParticipants,
        closesAt: table.registrationClosesAt ?? table.drawScheduledAt,
        drawAt: snapshot?.drawScheduledAt ?? table.drawScheduledAt,
        estimatedPool: snapshot?.estimatedPool ?? estimatedPool,
        drawState: status === "drawing" ? "drawing" : revealed ? "revealed" : "idle",
      }}
    />
  );
}
