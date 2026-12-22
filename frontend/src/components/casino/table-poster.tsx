import { CalendarClock, Crown, Trophy } from "lucide-react";
import Image from "next/image";
import type { ReactNode } from "react";
import { StatusBadge } from "@/components/tables/status-badge";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { FriendlyDate } from "@/components/ui/friendly-date";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";
import { bidsOf, categoryLabels, feeOf, roomArt, roomOf, tableAction } from "@/lib/rooms";
import { credits } from "@/types/finance";
import type { PublicTable } from "@/types/table";
import { DigitalChip } from "./digital-chip";
import { SeatMeter } from "./seat-meter";

export function RoomImage({ table, sizes, className, eager }: {
  table: Pick<PublicTable, "theme" | "imageUrl">; sizes: string; className?: string; eager?: boolean;
}) {
  const custom = table.imageUrl;
  return (
    <Image
      src={custom || roomArt[roomOf(table)]}
      alt=""
      fill
      sizes={sizes}
      unoptimized={Boolean(custom)}
      loading={eager ? "eager" : "lazy"}
      referrerPolicy={custom ? "no-referrer" : undefined}
      className={cn("object-cover", className)}
    />
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-[0.8125rem] text-paper/65">{label}</dt>
      <dd className="mt-0.5 flex items-center gap-1.5 text-[0.9375rem] font-bold">{children}</dd>
    </div>
  );
}

/** A table on the casino floor. The whole poster opens the table. */
export function TablePoster({ table, className }: { table: PublicTable; className?: string }) {
  const fee = feeOf(table);
  const bids = bidsOf(table);
  const cta = tableAction(table);
  return (
    <article data-room={roomOf(table)} className={cn("poster room-frame flex min-h-[35rem] flex-col justify-end rounded-xl", className)}>
      <div className="absolute inset-x-0 top-0 h-[58%] overflow-hidden">
        <RoomImage table={table} sizes="(min-width: 1536px) 22vw, (min-width: 768px) 40vw, 90vw" />
      </div>
      <div className="room-shade" />
      <div className="absolute inset-x-3 top-3 flex flex-wrap items-start justify-between gap-2">
        <StatusBadge status={table.status} />
        {table.category === "vip" ? <Badge tone="gold"><Crown className="size-3.5" aria-hidden />VIP</Badge>
          : table.isSample ? <Badge tone="slate">Sample</Badge> : null}
      </div>

      <div className="relative p-4 sm:p-5">
        <p className="text-sm font-semibold text-(--room)">{categoryLabels[table.category ?? "classic"]}</p>
        <h3 className="mt-0.5 type-table-title wrap-anywhere">{table.name}</h3>

        <div className="mt-4 flex items-center gap-3">
          <DigitalChip size={44} tone={fee ? "gold" : "emerald"} />
          <div>
            <p className="text-[0.8125rem] text-paper/65">Entry fee</p>
            <p className="text-xl leading-tight font-extrabold text-gold-bright">
              {fee ? <>{credits(fee)} <span className="text-sm font-semibold text-paper/75">demo credits</span></> : "Free to join"}
            </p>
          </div>
        </div>

        <SeatMeter taken={table.currentParticipants} capacity={table.maxParticipants} className="mt-4" />

        <dl className="mt-4 grid grid-cols-2 gap-x-3 gap-y-3 border-t border-white/12 pt-3">
          <Fact label="Winners"><Trophy className="size-4 text-gold" aria-hidden />{formatNumber(table.winnerCount)}</Fact>
          <Fact label="Bids">{bids ? `${credits(bids.minBid)} to ${credits(bids.maxBid)}` : "No bids"}</Fact>
          <div className="col-span-2 flex items-center justify-between gap-3 text-[0.9375rem]">
            <dt className="flex items-center gap-1.5 text-paper/65"><CalendarClock className="size-4 text-gold" aria-hidden />Draw</dt>
            <dd className="font-bold"><FriendlyDate value={table.drawScheduledAt} /></dd>
          </div>
        </dl>

        <ButtonLink href={`/tables/${table.slug}`} size="lg" variant={cta.primary ? "gold" : "goldOutline"} className="mt-4 w-full after:absolute after:-inset-[100rem]">
          {cta.label}
        </ButtonLink>
      </div>
    </article>
  );
}
