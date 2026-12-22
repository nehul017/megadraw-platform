import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { RoomImage } from "@/components/casino/table-poster";
import { StatusBadge } from "@/components/tables/status-badge";
import { Countdown } from "@/components/ui/countdown";
import { roomOf } from "@/lib/rooms";
import type { PublicTable } from "@/types/table";

const waiting = ["upcoming", "open", "almost_full", "full", "closed"];

/** The member's own seats, one tap from the live table. */
export function SeatStrip({ tables, now }: { tables: PublicTable[]; now: number }) {
  return (
    <ul className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
      {tables.map((table) => {
        const counting = waiting.includes(table.status) && Date.parse(table.drawScheduledAt) > now;
        return (
          <li key={table.id}>
            <Link href={`/tables/${table.slug}`} data-room={roomOf(table)}
              className="room-frame group flex min-h-28 items-center gap-4 rounded-xl border border-gold/30 p-4 transition hover:border-(--room)">
              <RoomImage table={table} sizes="(min-width: 768px) 45vw, 95vw" className="object-[50%_65%]" />
              <span aria-hidden className="absolute inset-0 bg-[linear-gradient(90deg,var(--room-deep)_25%,color-mix(in_srgb,var(--room-deep)_55%,transparent))]" />
              <span className="relative min-w-0 flex-1">
                <StatusBadge status={table.status} />
                <span className="mt-2 block truncate font-marquee text-2xl">{table.name}</span>
                <span className="mt-1 block text-[0.9375rem] text-paper/80">
                  {counting ? <>Draw in <Countdown target={table.drawScheduledAt} compact className="text-gold-bright" /></>
                    : table.status === "completed" ? "Winners posted" : table.status === "drawing" ? "Drawing now" : "Waiting for the result"}
                </span>
              </span>
              <ChevronRight aria-hidden className="relative size-6 shrink-0 text-gold-bright transition-transform group-hover:translate-x-1" />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
