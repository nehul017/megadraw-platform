import { Trophy } from "lucide-react";
import Link from "next/link";
import { NumberBall } from "@/components/casino/number-ball";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { formatDate } from "@/lib/format";
import { getWinners } from "@/services/tables";
import type { PublicWinner } from "@/types/table";

export const metadata = { title: "Winners" };
export const dynamic = "force-dynamic";

/** One wall per draw, winners in finishing order. */
function byDraw(winners: PublicWinner[]) {
  const groups = new Map<string, PublicWinner[]>();
  for (const winner of winners) {
    const key = winner.drawId ?? winner.drawIdentifier;
    groups.set(key, [...(groups.get(key) ?? []), winner]);
  }
  return [...groups.values()]
    .map((group) => group.sort((a, b) => (a.placement ?? 0) - (b.placement ?? 0)))
    .sort((a, b) => Date.parse(b[0].publishedAt) - Date.parse(a[0].publishedAt));
}

export default async function WinnersPage() {
  const winners = await getWinners(24).catch(() => null);
  return (
    <main className="wrap pt-7 lg:pt-9">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
        <div>
          <h1 className="type-page">Winners wall</h1>
          <p className="mt-2 max-w-2xl text-lg text-mist">Real names stay private. Each entry is shown by its code, and any prizes are demo credits.</p>
        </div>
        <ButtonLink variant="outline" href="/draws#history">See past draws</ButtonLink>
      </header>
      {!winners ? <p role="alert" className="text-mist">Results aren&apos;t available right now. Please try again soon.</p>
        : !winners.length ? <EmptyState icon={Trophy} title="No winners yet" description="The first winners appear here after the next draw."
            action={<ButtonLink href="/tables" variant="gold">Find a table</ButtonLink>} /> : null}
      <div className="space-y-5">
        {byDraw(winners ?? []).map((group) => {
          const [first] = group;
          return (
            <section key={first.id} className="room-felt overflow-hidden rounded-xl border border-gold/45">
              <header className="flex flex-wrap items-center justify-between gap-3 border-b border-gold/30 bg-black/30 px-5 py-4">
                <div>
                  <h2 className="type-table-title wrap-anywhere">{first.tableName}</h2>
                  <p className="mt-1 text-paper/75">{formatDate(first.publishedAt)}, draw {first.drawIdentifier}</p>
                </div>
                <div className="flex items-center gap-3">
                  {first.isSample && <Badge tone="slate">Sample data</Badge>}
                  <Link href={first.drawId ? `/draws/${first.drawId}` : "/draws#history"} className="inline-flex min-h-11 items-center font-bold text-gold-bright hover:underline">Open this draw</Link>
                </div>
              </header>
              <ol className="grid gap-x-6 gap-y-5 p-5 sm:grid-cols-2 sm:p-6 xl:grid-cols-4">
                {group.map((winner) => {
                  const top = winner.placement === 1;
                  return (
                    <li key={winner.id} className={`flex items-center gap-4 ${top ? "sm:col-span-2 xl:row-span-2" : ""}`}>
                      <NumberBall placement={winner.placement ?? 1} size={top ? 116 : 54} />
                      <span className="min-w-0">
                        {top && <span className="block font-bold text-gold-bright">First place</span>}
                        <span className={`block wrap-anywhere ${top ? "type-table-title" : "text-lg leading-tight font-bold"}`}>{winner.displayName}</span>
                        {!top && <span className="text-paper/70">Place {winner.placement}</span>}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </section>
          );
        })}
      </div>
    </main>
  );
}
