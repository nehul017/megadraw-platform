import Link from "next/link";
import { Trophy } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/format";
import { getWinners } from "@/services/tables";
import type { PublicWinner } from "@/types/table";

export const metadata = {
  title: "Winners",
};

export const dynamic = "force-dynamic";

export default async function WinnersPage() {
  const winners: (PublicWinner & { drawId?: string })[] | null = await getWinners(24).catch(() => null);

  return (
    <main className="wrap py-16">
      <p className="eyebrow">MegaDraw · Winners</p>
      <h1 className="font-display mt-3 text-4xl font-semibold tracking-tight">Published placements</h1>
      <p className="mt-3 max-w-2xl text-mist">
        These demo results show anonymous entries, not personal details. Open a draw to verify its placements.
      </p>
      <Link className="mt-4 inline-block text-sm font-medium text-accent hover:underline" href="/draws#history">View draw history →</Link>
      {!winners ? <p role="alert" className="mt-8 text-mist">Results are temporarily unavailable.</p> :
        !winners.length ? <p className="mt-8 rounded-xl border border-line p-6 text-mist">No placements have been published yet.</p> : null}
      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {winners?.map((winner) => (
          <article key={winner.id} className="card-elevated rounded-xl p-5">
            <div className="flex items-center gap-2 text-lg font-semibold text-gold">
              <Trophy className="size-5" /> #{winner.placement}
            </div>
            <h2 className="mt-4 text-base font-medium">{winner.displayName}</h2>
            <p className="mt-1 break-words text-sm text-mist">{winner.tableName}</p>
            <Link href={winner.drawId ? `/draws/${winner.drawId}` : "/draws#history"} className="mt-3 inline-block break-all font-mono text-xs text-accent hover:underline">
              {winner.drawIdentifier}
            </Link>
            <p className="mt-2 text-sm text-mist">{formatDate(winner.publishedAt)}</p>
            {winner.isSample ? (
              <Badge tone="gold" className="mt-4">
                Sample data
              </Badge>
            ) : null}
          </article>
        ))}
      </div>
    </main>
  );
}
