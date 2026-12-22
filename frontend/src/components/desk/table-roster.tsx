import Link from "next/link";
import type { ReactNode } from "react";
import { RoomImage } from "@/components/casino/table-poster";
import { SeatMeter } from "@/components/casino/seat-meter";
import { StatusBadge } from "@/components/tables/status-badge";
import { formatDateTime } from "@/lib/format";
import { bidsOf, feeOf, roomOf } from "@/lib/rooms";
import { credits } from "@/types/finance";
import type { PublicTable } from "@/types/table";

/** Every table as one strip: room, seats, money and time, in the order staff check them. */
export function TableRoster({ tables, action, compact }: {
  tables: PublicTable[]; compact?: boolean; action?: (table: PublicTable) => ReactNode;
}) {
  return (
    <ul className="grid gap-2.5">
      {tables.map((table) => {
        const fee = feeOf(table);
        const bids = bidsOf(table);
        return (
          <li key={table.id} data-room={roomOf(table)} className="group relative grid overflow-hidden rounded-xl border border-line bg-surface transition hover:border-(--room)/70 sm:grid-cols-[8.5rem_minmax(0,1fr)]">
            <div aria-hidden className="relative h-24 overflow-hidden sm:h-auto">
              <RoomImage table={table} sizes="(min-width: 640px) 9rem, 100vw" className="transition-transform duration-700 group-hover:scale-106" />
              <div className="absolute inset-0 bg-[linear-gradient(90deg,transparent_55%,var(--color-surface))] max-sm:bg-[linear-gradient(180deg,transparent_40%,var(--color-surface))]" />
            </div>
            <div className={`grid items-center gap-x-6 gap-y-3 p-4 ${compact ? "md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]" : "md:grid-cols-2 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1.1fr)_auto]"}`}>
              <div className="min-w-0">
                <Link href={`/admin/tables/${table.id}`} className="font-marquee text-xl leading-tight wrap-anywhere hover:text-gold-bright">{table.name}</Link>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <StatusBadge status={table.status} />
                  {table.visibility === "unlisted" && <span className="text-sm text-mist">Unlisted</span>}
                  {table.featured && <span className="text-sm text-gold-bright">Featured</span>}
                </div>
              </div>
              <SeatMeter taken={table.currentParticipants} capacity={table.maxParticipants} />
              {!compact && (
                <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-0.5 text-[0.9375rem]">
                  <dt className="text-mist">Entry</dt><dd className="font-semibold">{fee ? credits(fee) : "Free"}{bids && `, bids ${credits(bids.minBid)} to ${credits(bids.maxBid)}`}</dd>
                  <dt className="text-mist">Winners</dt><dd className="font-semibold">{table.winnerCount}</dd>
                  <dt className="text-mist">Draw</dt><dd className="font-semibold">{formatDateTime(table.drawScheduledAt)}</dd>
                </dl>
              )}
              {action && <div className="flex xl:justify-end">{action(table)}</div>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
