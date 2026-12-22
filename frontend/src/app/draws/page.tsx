import { CalendarClock, Trophy } from "lucide-react";
import Link from "next/link";
import { DrawTheatre } from "@/components/casino/draw-theatre";
import { NumberBall } from "@/components/casino/number-ball";
import { DrawBoard } from "@/components/lobby/draw-board";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { FriendlyDate } from "@/components/ui/friendly-date";
import { SectionHeader } from "@/components/ui/section-header";
import { DrawClock } from "@/features/draws/draw-stage";
import { requestTime } from "@/lib/request-time";
import { getDrawHistory, getUpcomingDraws } from "@/services/tables";

export const metadata = { title: "Draw room" };
export const dynamic = "force-dynamic";

export default async function DrawsIndexPage() {
  const [upcoming, history] = await Promise.all([
    getUpcomingDraws(12).catch(() => null),
    getDrawHistory(24).catch(() => null),
  ]);
  const now = requestTime();
  const next = upcoming?.find((draw) => draw.status === "scheduled" && Date.parse(draw.scheduledAt) > now);

  return (
    <main className="wrap pt-4 lg:pt-5">
      <DrawTheatre header={(
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="type-page">Draw room</h1>
            <p className="mt-1 max-w-md text-paper/80">Watch the clock, then see the winners. Any prizes are demo credits.</p>
          </div>
          {next && <Badge tone="gold">Next up</Badge>}
        </div>
      )}>
        {next ? (
          <>
            <p className="type-table-title mb-3 text-[clamp(1.5rem,3.4vw,2.6rem)] wrap-anywhere">{next.tableName}</p>
            <DrawClock draw={next} size="lg" />
            <ButtonLink href={`/draws/${next.id}`} variant="gold" size="lg" className="mt-4">Go to this draw</ButtonLink>
          </>
        ) : <p className="type-table-title">No draw on the clock right now</p>}
      </DrawTheatre>

      <section className="mt-10">
        <SectionHeader title="Coming up" description="Every draw runs at its published time." />
        {!upcoming ? <p role="alert" className="text-mist">The schedule isn&apos;t available right now. Please try again soon.</p>
          : upcoming.length ? <DrawBoard draws={upcoming} now={now} />
          : <EmptyState icon={CalendarClock} title="No draws scheduled" description="New draws appear here as soon as a table opens."
              action={<ButtonLink href="/tables" variant="gold">See the tables</ButtonLink>} />}
      </section>

      <section id="history" className="mt-10 scroll-mt-24">
        <SectionHeader title="Past draws" description="Open a draw to see its winners and check the result yourself."
          action={<Link href="/winners" className="font-bold text-gold-bright hover:underline">All winners</Link>} />
        {!history ? <p role="alert" className="text-mist">Past draws aren&apos;t available right now.</p>
          : !history.length ? <EmptyState icon={Trophy} title="No results yet" description="Winners appear here after the first draw." />
          : (
            <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {history.map((draw) => (
                <li key={draw.id} className="ticket relative grid grid-cols-[6.5rem_minmax(0,1fr)] rounded-xl transition hover:brightness-125">
                  <div className="grid place-items-center gap-1 py-5 text-center">
                    <NumberBall placement={draw.winnerCount} size={52} />
                    <span className="text-sm text-mist">{draw.winnerCount === 1 ? "winner" : "winners"}</span>
                  </div>
                  <div className="min-w-0 p-5">
                    <h3 className="type-table-title wrap-anywhere">
                      <Link href={`/draws/${draw.id}`} className="after:absolute after:inset-0">{draw.tableName}</Link>
                    </h3>
                    <p className="mt-1.5 text-mist">{draw.publishedAt ? <FriendlyDate value={draw.publishedAt} /> : "Result pending"}</p>
                    <p className="mt-3 flex flex-wrap items-center gap-2 text-sm text-mist">
                      <Badge tone={draw.seedReveal ? "emerald" : "slate"}>{draw.seedReveal ? "Can be checked" : draw.isSample ? "Sample" : "Sealed"}</Badge>
                      {draw.identifier}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
      </section>
    </main>
  );
}
