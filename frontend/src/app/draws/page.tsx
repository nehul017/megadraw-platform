import { CalendarClock, Hash, ShieldCheck, Trophy } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { DrawClock } from "@/features/draws/draw-stage";
import { EmptyState } from "@/components/ui/empty-state";
import { formatDateTime } from "@/lib/format";
import { getDrawHistory, getUpcomingDraws } from "@/services/tables";

export const metadata = { title: "Draws" };
export const dynamic = "force-dynamic";

export default async function DrawsIndexPage() {
  const [upcoming, history] = await Promise.all([
    getUpcomingDraws(12).catch(() => null),
    getDrawHistory(24).catch(() => null),
  ]);

  return (
    <main className="wrap py-14">
      <p className="eyebrow">MegaDraw · Demo draws</p>
      <h1 className="font-display mt-3 text-4xl font-semibold tracking-tight text-paper">
        Draw schedule &amp; results
      </h1>
      <p className="mt-3 max-w-2xl text-mist">
        Follow a countdown or open a published draw to replay the placements in your browser.
        All entries are free. There are no cash prizes.
      </p>

      <section className="mt-10">
        <div className="flex items-center gap-2">
          <CalendarClock className="h-4 w-4 text-accent" />
          <h2 className="font-display text-xl text-paper">Upcoming</h2>
        </div>
        {!upcoming ? <p role="alert" className="mt-5 text-mist">The schedule is temporarily unavailable.</p> : upcoming.length === 0 ? (
          <EmptyState
            className="mt-5"
            icon={CalendarClock}
            title="No draws scheduled"
            description="New tables publish their draw schedule automatically."
          />
        ) : (
          <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {upcoming.map((draw) => (
              <Link
                key={draw.id}
                href={`/draws/${draw.id}`}
                className="card-elevated card-glow group block min-w-0 rounded-xl p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-mono text-xs text-accent">{draw.identifier}</p>
                  <Badge tone="gold">{draw.status}</Badge>
                </div>
                <p className="mt-4 break-words text-lg font-semibold text-paper">{draw.tableName}</p>
                <p className="mt-1 text-xs text-mist">
                  Draw {formatDateTime(draw.scheduledAt)}
                </p>
                <div className="mt-5"><DrawClock draw={draw} /></div>
                <p className="mt-4 flex flex-wrap items-center gap-1 text-xs text-mist">
                  <ShieldCheck className="size-3.5 text-accent" />
                  {draw.seedCommitment ? `${draw.seedCommitment.slice(0, 12)}…` : "Commitment pending"} <span className="ml-auto text-gold">{draw.winnerCount} placements</span>
                </p>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section id="history" className="mt-14 scroll-mt-24">
        <div className="flex items-center gap-2">
          <Trophy className="h-4 w-4 text-gold" />
          <h2 className="font-display text-xl text-paper">Published history</h2>
        </div>
        {!history ? <p role="alert" className="mt-5 text-mist">History is temporarily unavailable.</p> : history.length === 0 ? (
          <EmptyState
            className="mt-5"
            icon={Trophy}
            title="No draws published yet"
            description="Once the first draw concludes, winners appear here."
          />
        ) : (
          <div className="mt-5 overflow-x-auto rounded-xl border border-white/8 bg-surface/50">
            <table className="w-full text-sm">
              <thead className="bg-ink-2/80 text-[11px] uppercase tracking-[0.14em] text-mist">
                <tr>
                  <th className="px-4 py-3 text-left">Draw</th>
                  <th className="px-4 py-3 text-left">Table</th>
                  <th className="px-4 py-3 text-left">Winners</th>
                  <th className="px-4 py-3 text-left">Published</th>
                  <th className="px-4 py-3 text-left">Proof</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {history.map((draw) => (
                  <tr key={draw.id} className="text-paper">
                    <td className="px-4 py-3">
                      <Link
                        href={`/draws/${draw.id}`}
                        className="font-mono whitespace-nowrap text-accent hover:underline"
                      >
                        <Hash className="mr-1 inline h-3 w-3" />
                        {draw.identifier}
                      </Link>
                    </td>
                    <td className="px-4 py-3">{draw.tableName}</td>
                    <td className="px-4 py-3">{draw.winnerCount}</td>
                    <td className="px-4 py-3 text-mist">
                      {draw.publishedAt ? formatDateTime(draw.publishedAt) : "—"}
                    </td>
                    <td className="px-4 py-3">
                      {draw.seedReveal ? (
                        <Link className="text-accent hover:underline" href={`/draws/${draw.id}#verify`}>Verify</Link>
                      ) : (
                        <Badge tone="gold">Sealed</Badge>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
