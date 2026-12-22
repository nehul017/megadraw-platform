import { ArrowRight, CalendarClock, Clover, Trophy } from "lucide-react";
import Link from "next/link";
import { Countdown } from "@/components/ui/countdown";
import { formatDate, formatNumber } from "@/lib/format";
import { isJoinable, roomOf } from "@/lib/rooms";
import type { PlatformStats, PublicDraw, PublicTable, PublicWinner } from "@/types/table";

/** What is happening on the floor right now, built from the schedule and published results. */
export function FloorFeed({ tables, draws, winners, stats, now }: {
  tables: PublicTable[]; draws: PublicDraw[]; winners: PublicWinner[]; stats: PlatformStats | null; now: number;
}) {
  const next = draws.filter((draw) => draw.status === "scheduled" && Date.parse(draw.scheduledAt) > now).slice(0, 3);
  const results = [...new Map(winners.map((winner) => [winner.drawIdentifier, winner])).values()].slice(0, 2);
  const open = tables.filter(isJoinable).sort((a, b) => b.currentParticipants / b.maxParticipants - a.currentParticipants / a.maxParticipants).slice(0, 3);

  return (
    <aside aria-label="Live on the floor" className="casino-panel flex h-full flex-col rounded-xl">
      <div className="flex items-center justify-between gap-3 border-b border-gold/20 px-5 py-4">
        <h2 className="type-section">On the floor</h2>
        {stats && <p className="flex items-center gap-2 font-bold text-accent"><span className="pulse-dot" />{formatNumber(stats.activeTables)} {stats.activeTables === 1 ? "table" : "tables"} open</p>}
      </div>

      <div className="flex-1 divide-y divide-gold/12">
        {next.length > 0 && (
          <section className="px-5 py-4">
            <h3 className="mb-2.5 flex items-center gap-2 text-[0.9375rem] font-bold text-gold"><CalendarClock className="size-4.5" aria-hidden /> Drawing next</h3>
            <ul className="space-y-1">
              {next.map((draw) => (
                <li key={draw.id}>
                  <Link href={`/draws/${draw.id}`} className="-mx-2 flex min-h-11 items-center justify-between gap-3 rounded-lg px-2 hover:bg-white/5">
                    <span className="truncate font-semibold">{draw.tableName}</span>
                    <Countdown target={draw.scheduledAt} compact className="shrink-0 text-gold-bright" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        {open.length > 0 && (
          <section className="px-5 py-4">
            <h3 className="mb-2.5 flex items-center gap-2 text-[0.9375rem] font-bold text-gold"><Clover className="size-4.5" aria-hidden /> Seats open</h3>
            <ul className="space-y-1">
              {open.map((table) => (
                <li key={table.id} data-room={roomOf(table)}>
                  <Link href={`/tables/${table.slug}`} className="-mx-2 flex min-h-11 items-center gap-3 rounded-lg px-2 hover:bg-white/5">
                    <span aria-hidden className="size-3 shrink-0 rounded-full bg-(--room) shadow-[0_0_10px_var(--room)]" />
                    <span className="truncate font-semibold">{table.name}</span>
                    <span className="ml-auto shrink-0 text-mist">{formatNumber(table.maxParticipants - table.currentParticipants)} left</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        {results.length > 0 && (
          <section className="px-5 py-4">
            <h3 className="mb-2.5 flex items-center gap-2 text-[0.9375rem] font-bold text-gold"><Trophy className="size-4.5" aria-hidden /> Winners posted</h3>
            <ul className="space-y-1">
              {results.map((result) => (
                <li key={result.drawIdentifier}>
                  <Link href={result.drawId ? `/draws/${result.drawId}` : "/draws#history"} className="-mx-2 flex min-h-11 items-center justify-between gap-3 rounded-lg px-2 hover:bg-white/5">
                    <span className="truncate font-semibold">{result.tableName}</span>
                    <span className="shrink-0 text-sm text-mist">{formatDate(result.publishedAt)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        {!next.length && !open.length && !results.length && <p className="px-5 py-8 text-mist">The floor is quiet. New tables and draws show up here as soon as they are scheduled.</p>}
      </div>

      <Link href="/how-it-works" className="group flex items-center justify-between gap-3 border-t border-gold/20 px-5 py-4 font-bold text-gold-bright hover:bg-gold/8">
        New here? Learn to play in a minute <ArrowRight aria-hidden className="size-5 shrink-0 transition-transform group-hover:translate-x-1" />
      </Link>
    </aside>
  );
}
