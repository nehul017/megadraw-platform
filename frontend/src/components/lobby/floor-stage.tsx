"use client";

import { ChevronLeft, ChevronRight, Eye, Trophy } from "lucide-react";
import Image from "next/image";
import { useRef, useState, type PointerEvent } from "react";
import { DigitalChip } from "@/components/casino/digital-chip";
import { SeatMeter } from "@/components/casino/seat-meter";
import { RoomImage } from "@/components/casino/table-poster";
import { StatusBadge } from "@/components/tables/status-badge";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Countdown } from "@/components/ui/countdown";
import { useTableSocket } from "@/hooks/useTableSocket";
import { cn } from "@/lib/cn";
import { categoryLabels, feeOf, isJoinable, roomArt, roomOf } from "@/lib/rooms";
import { credits } from "@/types/finance";
import type { PublicTable } from "@/types/table";

/** The selected table fills the stage; choosing another one changes the room. */
export function FloorStage({ tables }: { tables: PublicTable[] }) {
  const [index, setIndex] = useState(0);
  const stage = useRef<HTMLElement>(null);
  const base = tables[index];
  const snapshot = useTableSocket(base.visibility === "unlisted" ? null : base.id);
  const table = snapshot ? { ...base, ...snapshot } : base;
  const room = roomOf(table);
  const fee = feeOf(table);
  const joinable = isJoinable(table);
  const step = (by: number) => setIndex((current) => (current + by + tables.length) % tables.length);

  // The room shifts slightly against the pointer, like leaning over the table.
  function lean(event: PointerEvent) {
    if (event.pointerType !== "mouse" || !stage.current) return;
    const box = stage.current.getBoundingClientRect();
    stage.current.style.setProperty("--lx", `${((event.clientX - box.left) / box.width - 0.5) * -22}px`);
    stage.current.style.setProperty("--ly", `${((event.clientY - box.top) / box.height - 0.5) * -14}px`);
  }

  return (
    <section
      ref={stage}
      onPointerMove={lean}
      data-room={room}
      aria-label="Featured tables"
      className="room-frame flex h-full min-h-[38rem] flex-col justify-end rounded-xl border border-gold/35 shadow-lift sm:min-h-[36rem]"
    >
      <div key={table.id} className="lights-up absolute inset-0">
        <div className="absolute -inset-6 max-sm:bottom-auto max-sm:h-[26rem] sm:left-[24%] transition-transform duration-700 ease-out motion-safe:translate-x-(--lx,0px) motion-safe:translate-y-(--ly,0px)">
          <RoomImage table={table} eager sizes="(min-width: 1024px) 70vw, 100vw" className="slow-push object-[50%_55%] sm:object-[50%_60%]" />
        </div>
      </div>
      <div aria-hidden className="absolute inset-0 bg-[linear-gradient(0deg,var(--room-deep)_52%,transparent_82%)] sm:bg-[linear-gradient(90deg,var(--room-deep)_24%,color-mix(in_srgb,var(--room-deep)_62%,transparent)_46%,transparent_68%),linear-gradient(0deg,var(--room-deep)_6%,transparent_34%)]" />

      <div className="relative grid grid-cols-[minmax(0,1fr)] gap-6 p-5 pt-40 sm:p-7">
        <div key={table.id} className="rise max-w-xl" aria-live="polite">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={table.status} />
            <Badge tone="gold">{categoryLabels[table.category ?? "classic"]}</Badge>
            {table.isSample && <Badge>Sample</Badge>}
          </div>
          <h2 className="mt-3 type-marquee wrap-anywhere">{table.name}</h2>
          <p className="mt-3 line-clamp-2 max-w-lg text-lg leading-relaxed text-paper/85">{table.summary}</p>

          <div className="mt-5 flex flex-wrap items-center gap-x-7 gap-y-3">
            <p className="flex items-center gap-2.5">
              <DigitalChip size={40} tone={fee ? "gold" : "emerald"} />
              <span><span className="block text-sm text-paper/70">Entry fee</span>
                <strong className="text-lg text-gold-bright">{fee ? `${credits(fee)} credits` : "Free"}</strong></span>
            </p>
            <p className="flex items-center gap-2.5">
              <Trophy className="size-8 text-gold" strokeWidth={1.5} aria-hidden />
              <span><span className="block text-sm text-paper/70">Winners</span><strong className="text-lg">{table.winnerCount}</strong></span>
            </p>
          </div>

          <div className="mt-5 grid max-w-md gap-4">
            <SeatMeter taken={table.currentParticipants} capacity={table.maxParticipants} />
            <div>
              <p className="mb-2 text-sm font-semibold text-paper/75">Draw starts in</p>
              <Countdown key={table.drawScheduledAt} target={table.drawScheduledAt} className="max-w-xs" />
            </div>
          </div>

          <ButtonLink href={`/tables/${table.slug}`} variant="gold" size="2xl" className="btn-shine mt-6 max-sm:w-full">
            {joinable ? "Take a seat" : <><Eye className="size-5" aria-hidden /> Watch this table</>}
          </ButtonLink>
        </div>

        {tables.length > 1 && (
          <div className="flex items-center gap-2">
            <button type="button" aria-label="Previous table" onClick={() => step(-1)} className="grid size-11 shrink-0 place-items-center rounded-full border border-gold/40 bg-black/60 text-gold-bright hover:border-gold-bright max-sm:hidden"><ChevronLeft className="size-5" /></button>
            <div role="group" aria-label="Choose a table" className="no-scrollbar -mx-1 flex min-w-0 gap-2 overflow-x-auto p-1">
              {tables.map((item, i) => (
                <button key={item.id} type="button" aria-pressed={i === index} onClick={() => setIndex(i)} data-room={roomOf(item)}
                  className={cn(
                    "relative h-16 w-36 shrink-0 overflow-hidden rounded-lg border-2 text-left transition sm:w-40",
                    i === index ? "border-gold-bright" : "border-white/20 opacity-75 hover:opacity-100",
                  )}>
                  <Image src={roomArt[roomOf(item)]} alt="" fill sizes="160px" className="object-cover object-[50%_70%]" />
                  <span className="absolute inset-0 bg-[linear-gradient(0deg,rgb(0_0_0/85%),rgb(0_0_0/20%))]" />
                  <span className="absolute inset-x-2.5 bottom-1.5 truncate text-sm font-bold">{item.name}</span>
                </button>
              ))}
            </div>
            <button type="button" aria-label="Next table" onClick={() => step(1)} className="grid size-11 shrink-0 place-items-center rounded-full border border-gold/40 bg-black/60 text-gold-bright hover:border-gold-bright max-sm:hidden"><ChevronRight className="size-5" /></button>
          </div>
        )}
      </div>
    </section>
  );
}
