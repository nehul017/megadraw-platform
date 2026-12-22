"use client";

import { ArrowRight, Trophy } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { DigitalChip } from "@/components/casino/digital-chip";
import { SeatMeter } from "@/components/casino/seat-meter";
import { RoomImage } from "@/components/casino/table-poster";
import { StatusBadge } from "@/components/tables/status-badge";
import { FriendlyDate } from "@/components/ui/friendly-date";
import { cn } from "@/lib/cn";
import { categoryLabels, feeOf, isJoinable, roomOf } from "@/lib/rooms";
import { credits } from "@/types/finance";
import type { PublicTable } from "@/types/table";

/**
 * A corridor of rooms. On wide screens the room you point at opens and the others
 * narrow; on smaller screens the rooms are swiped, with every detail showing.
 */
export function TableDoors({ tables }: { tables: PublicTable[] }) {
  const [open, setOpen] = useState(0);
  return (
    <ul className="snap-carousel -mx-(--gutter) flex snap-x snap-mandatory gap-3 overflow-x-auto px-(--gutter) pb-2 lg:mx-0 lg:h-[36rem] lg:gap-2 lg:overflow-visible lg:px-0">
      {tables.map((table, index) => {
        const active = index === open;
        const fee = feeOf(table);
        return (
          <li key={table.id} data-room={roomOf(table)}
            onMouseEnter={() => setOpen(index)} onFocus={() => setOpen(index)}
            className={cn(
              "room-frame relative flex min-h-[32rem] w-[84vw] max-w-[25rem] shrink-0 snap-center flex-col justify-end rounded-xl border transition-[flex-grow,border-color] duration-700 ease-(--ease-house) lg:w-0 lg:max-w-none lg:min-w-0 lg:shrink lg:basis-0",
              index === 4 && "lg:max-xl:hidden",
              active ? "border-gold/45 lg:grow-[3.6] lg:border-gold-bright" : "border-gold/30 lg:grow",
            )}>
            <RoomImage table={table} sizes="(min-width: 1024px) 60vw, 90vw"
              className={cn("object-[50%_60%] transition-[filter] duration-700", !active && "lg:brightness-60")} />
            <div aria-hidden className="absolute inset-0 bg-[linear-gradient(0deg,var(--room-deep)_22%,color-mix(in_srgb,var(--room-deep)_72%,transparent)_46%,transparent_74%)]" />
            <div className="absolute top-4 left-4"><StatusBadge status={table.status} /></div>
            <div className="relative overflow-hidden p-5 lg:p-4 xl:p-6">
              <p className="text-sm font-semibold text-(--room)">{categoryLabels[table.category ?? "classic"]}{table.isSample ? ", sample" : ""}</p>
              <h3 className={cn("mt-1 type-table-title break-words", !active && "lg:text-[1.15rem]! xl:text-[1.35rem]!")}>
                <Link href={`/tables/${table.slug}`} className="after:absolute after:-inset-[60rem]">{table.name}</Link>
              </h3>
              <div className={cn("grid transition-[grid-template-rows,opacity] duration-700 ease-(--ease-house)", active ? "lg:grid-rows-[1fr]" : "lg:grid-rows-[0fr] lg:opacity-0")}>
                <div className="min-h-0 overflow-hidden lg:w-[26rem]">
                  <p className="mt-2 line-clamp-2 leading-relaxed text-paper/85">{table.summary}</p>
                  <div className="mt-4 flex flex-wrap items-center gap-x-7 gap-y-3">
                    <p className="flex items-center gap-2.5">
                      <DigitalChip size={38} tone={fee ? "gold" : "emerald"} />
                      <span><span className="block text-sm text-paper/70">Entry fee</span>
                        <strong className="text-lg text-gold-bright">{fee ? `${credits(fee)} credits` : "Free"}</strong></span>
                    </p>
                    <p className="flex items-center gap-2.5">
                      <Trophy className="size-7 text-gold" strokeWidth={1.5} aria-hidden />
                      <span><span className="block text-sm text-paper/70">Winners</span><strong className="text-lg">{table.winnerCount}</strong></span>
                    </p>
                  </div>
                  <SeatMeter taken={table.currentParticipants} capacity={table.maxParticipants} className="mt-4" />
                  <p className="mt-3 text-paper/75">Draw: <FriendlyDate value={table.drawScheduledAt} className="font-bold text-paper" /></p>
                  <p aria-hidden className="brass mt-5 inline-flex h-12 items-center gap-2 rounded-lg px-6 font-bold">
                    {isJoinable(table) ? "Take a seat" : "View table"} <ArrowRight className="size-4.5" />
                  </p>
                </div>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
