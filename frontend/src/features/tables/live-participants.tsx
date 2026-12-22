"use client";

import { Clock3, Trophy, Users } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { StatusBadge } from "@/components/tables/status-badge";
import { Countdown } from "@/components/ui/countdown";
import { ProgressBar } from "@/components/ui/progress-bar";
import { useTableSocket } from "@/hooks/useTableSocket";
import type { PublicTable } from "@/types/table";
import { JoinTableButton } from "./join-table-button";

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
    <section className="gold-frame relative space-y-5 overflow-hidden rounded-[1.75rem] p-5 shadow-[0_24px_70px_rgb(0_0_0/45%)] [--frame-fill:#0c2119] sm:p-6">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-2xl font-semibold">{joined ? "Your seat" : "Join this table"}</h2>
        <StatusBadge status={status} />
      </div>
      <div>
        <div className="mb-2 flex flex-wrap justify-between gap-2 text-base font-bold">
          <span className="flex items-center gap-2"><Users size={18} className="text-gold" />Players: {seats} / {capacity}</span>
          <span className="flex items-center gap-2 text-gold-bright"><Trophy size={18} />{table.winnerCount} {table.winnerCount === 1 ? "winner" : "winners"}</span>
        </div>
        <ProgressBar value={seats} max={capacity} tone="gold" />
        {current.registrationOpen && <p className="mt-2 text-sm text-mist">{capacity - seats} seats left</p>}
      </div>
      {counting && (
        <div>
          <p className="mb-3 flex items-center gap-2 text-base font-bold text-mist">
            <Clock3 size={18} className="text-gold" />{opens ? "Joining opens in" : closes ? "Joining closes in" : "Draw starts in"}
          </p>
          <Countdown target={new Date(Date.parse(target) - offset)} />
        </div>
      )}
      {action ?? <JoinTableButton key={`${table.id}-${joined}`} table={current} joined={joined} signedIn={signedIn} />}
      <p className="border-t pt-4 text-sm leading-6 text-mist">{note ?? "One seat per player. You can leave until joining closes. Demo only, with no payments or cash prizes."}</p>
    </section>
  );
}
