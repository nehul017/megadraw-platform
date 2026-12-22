"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { SeatMeter } from "@/components/casino/seat-meter";
import { Countdown } from "@/components/ui/countdown";
import { useTableSocket } from "@/hooks/useTableSocket";
import type { PublicTable } from "@/types/table";
import { JoinTableButton } from "./join-table-button";

/** The seat console beside the table: clock, live seat count and the one action that applies. */
export function LiveParticipants({ table, joined, signedIn, action, note }: {
  table: PublicTable; joined: boolean; signedIn: boolean;
  /** Replaces the free-seat join button, e.g. with the demo-credit participation flow. */
  action?: ReactNode;
  note?: string;
}) {
  const router = useRouter();
  const snapshot = useTableSocket(table.visibility === "unlisted" ? null : table.id);
  const current = snapshot ? { ...table, ...snapshot } : table;
  const { currentParticipants: seats, maxParticipants: capacity, status } = current;
  const drawAt = current.drawScheduledAt;
  const opens = status === "upcoming" && table.registrationOpensAt;
  const closes = current.registrationOpen && table.registrationClosesAt;
  const target = opens || closes || drawAt;
  const offset = snapshot?.clockOffsetMs ?? 0;
  const counting = !["drawing", "completed", "cancelled"].includes(status);

  useEffect(() => {
    if (!counting) return;
    const remaining = Date.parse(target) - Date.now() - offset;
    if (remaining < -1000 || remaining > 2_147_480_000) return;
    const timeout = setTimeout(() => router.refresh(), Math.max(0, remaining) + 250);
    return () => clearTimeout(timeout);
  }, [router, target, offset, counting]);

  return (
    <section className="gold-frame overflow-hidden rounded-xl">
      <h2 className="room-felt border-b border-gold/35 px-5 py-4 type-section">{joined ? "Your seat" : "Join this table"}</h2>
      <div className="space-y-5 p-5">
        {counting && (
          <div>
            <p className="mb-2.5 font-semibold text-mist">{opens ? "Joining opens in" : closes ? "Joining closes in" : "Draw starts in"}</p>
            <Countdown target={new Date(Date.parse(target) - offset)} />
          </div>
        )}
        <SeatMeter taken={seats} capacity={capacity} />
        {action ?? <JoinTableButton key={`${table.id}-${joined}`} table={current} joined={joined} signedIn={signedIn} />}
        <p className="border-t pt-4 text-sm leading-6 text-mist">{note ?? "One seat per player. You can leave until joining closes. Demo only, with no payments or cash prizes."}</p>
      </div>
    </section>
  );
}
