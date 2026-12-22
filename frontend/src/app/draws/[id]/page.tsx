import { Hash, ShieldCheck, Trophy, Users } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DrawAnimation } from "@/components/casino/draw-animation";
import { PrizePoolCard, WinnerDistribution } from "@/components/casino/finance-cards";
import { Badge } from "@/components/ui/badge";
import { credits } from "@/types/finance";
import { DrawClock, WinnerReveal } from "@/features/draws/draw-stage";
import { ApiError } from "@/services/api";
import { VerificationBlock } from "@/features/draws/verification-report";
import { formatDateTime } from "@/lib/format";
import { getDraw } from "@/services/tables";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!/^[a-f0-9]{24}$/i.test(id)) return { title: "Draw" };
  try {
    const { draw } = await getDraw(id);
    return { title: `${draw.identifier} · Draw` };
  } catch {
    return { title: "Draw" };
  }
}

export const dynamic = "force-dynamic";

export default async function DrawDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!/^[a-f0-9]{24}$/i.test(id)) notFound();
  let payload;
  try {
    payload = await getDraw(id);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
  const { draw, table, results, economy, settlement, allocations } = payload;
  const published = draw.status === "published";
  const amountByPlacement = new Map((allocations ?? []).map((a) => [a.winnerNumber, a.amount]));
  const reveal = published && draw.seedReveal
    ? results.map((r, i) => ({ placement: r.placement ?? i + 1, label: r.displayName, amount: amountByPlacement.get(r.placement ?? i + 1) }))
    : [];

  return (
    <main className="mx-auto w-full max-w-5xl px-5 py-14 sm:px-8">
      <nav className="text-xs text-mist">
        <Link href="/draws" className="hover:text-accent">
          Draws
        </Link>
        <span className="mx-2">/</span>
        <span className="text-paper">{draw.identifier}</span>
      </nav>

      <div className="mt-6 flex flex-wrap items-start justify-between gap-6">
        <div className="min-w-0">
          <p className="eyebrow">MegaDraw · {draw.isSample ? "Sample draw" : "Demo draw"}</p>
          <h1 className="font-display mt-3 flex items-center gap-2 break-all text-2xl font-semibold tracking-tight text-paper sm:text-4xl">
            <Hash className="h-6 w-6 text-accent" />
            {draw.identifier}
          </h1>
          {table ? (
            <p className="mt-2 text-sm text-mist">
              For{" "}
              <Link
                href={`/tables/${table.slug}`}
                className="text-paper hover:text-accent"
              >
                {table.name}
              </Link>
            </p>
          ) : null}
        </div>
        <Badge
          tone={
            draw.status === "published"
              ? "emerald"
              : draw.status === "scheduled"
                ? "gold"
                : draw.status === "cancelled"
                  ? "rose"
                  : "violet"
          }
        >
          {draw.status}
        </Badge>
      </div>

      {reveal.length > 0 && (
        <div className="mt-8">
          <DrawAnimation items={reveal} title={`${table?.name ?? draw.tableName} · verified result`} />
        </div>
      )}

      {economy?.enabled && (
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {settlement ? <PrizePoolCard economy={economy} final={settlement} /> : (
            <section className="casino-panel rounded-2xl p-5">
              <p className="type-label text-gold">Prize pool</p>
              <p className="mt-3 text-sm text-mist">
                {draw.status === "cancelled" ? "The draw was cancelled. Reserved joining fees and bids were returned to members’ wallets."
                  : "The pool is settled by the server after the result is verified and published. No amounts are final until then."}
              </p>
            </section>
          )}
          <WinnerDistribution economy={economy}
            final={(allocations ?? []).map((a) => ({ winnerNumber: a.winnerNumber, tier: a.tier, amount: a.amount }))} />
          {settlement && (
            <section className="casino-panel rounded-2xl p-5 md:col-span-2">
              <h2 className="type-label text-mist">Settlement record</h2>
              <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-4">
                <div><dt className="text-mist">Entries captured</dt><dd className="font-semibold">{settlement.capturedEntries}</dd></div>
                <div><dt className="text-mist">Entries released</dt><dd className="font-semibold">{settlement.releasedEntries}</dd></div>
                <div><dt className="text-mist">Allocated</dt><dd className="font-semibold">{credits(settlement.allocated)}</dd></div>
                <div><dt className="text-mist">Rounding remainder</dt><dd className="font-semibold">{credits(settlement.roundingRemainder)}</dd></div>
              </dl>
              <p className="mt-3 break-all font-mono text-[11px] text-mist">Settlement hash {settlement.verificationHash}</p>
              <p className="mt-2 text-xs text-mist">Demo credits only. Amounts were credited to internal demo wallets; no money or crypto was paid out.</p>
            </section>
          )}
        </div>
      )}

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <section className="card-elevated space-y-6 rounded-xl p-5 sm:p-6">
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <p className="text-xs uppercase tracking-[0.14em] text-mist">Scheduled</p>
              <p className="mt-1 text-base text-paper">
                {formatDateTime(draw.scheduledAt)}
              </p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.14em] text-mist">Published</p>
              <p className="mt-1 text-base text-paper">
                {draw.publishedAt ? formatDateTime(draw.publishedAt) : draw.status === "cancelled" ? "Cancelled" : "Pending"}
              </p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.14em] text-mist">Winners</p>
              <p className="mt-1 flex items-center gap-1 text-base text-paper">
                <Trophy className="h-3.5 w-3.5 text-gold" />
                {draw.winnerCount}
              </p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.14em] text-mist">Participants</p>
              <p className="mt-1 flex items-center gap-1 text-base text-paper">
                <Users className="h-3.5 w-3.5 text-accent" />
                {draw.participantsSnapshotCount || "—"}
              </p>
            </div>
          </div>

          {!published && <DrawClock draw={draw} live />}

          <div className="rounded-xl border border-white/8 bg-ink-2/40 p-5">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-accent" />
              <h3 className="font-display text-sm text-paper">Commitment</h3>
            </div>
            <p className="mt-2 break-all font-mono text-xs text-paper">
              {draw.seedCommitment}
            </p>
            <p className="mt-2 text-xs text-mist">
              Save this SHA-256 commitment. After publication, the revealed seed must hash to this value.
            </p>
          </div>

          {published && draw.seedReveal ? (
            <div className="rounded-xl border border-accent/30 bg-accent/5 p-5">
              <h3 className="font-display text-sm text-accent">Seed reveal</h3>
              <p className="mt-2 break-all font-mono text-xs text-paper">
                {draw.seedReveal}
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-gold/30 bg-gold/5 p-5">
              <h3 className="font-display text-sm text-gold">Seed sealed</h3>
              <p className="mt-2 text-xs text-mist">
                {draw.status === "cancelled" ? "This seed will stay sealed." : "The seed remains private until publication."}
              </p>
            </div>
          )}
        </section>

        <aside className="card-elevated min-w-0 space-y-4 rounded-xl p-5 sm:p-6">
          <h2 className="text-lg font-semibold text-paper">Final placements</h2>
          {!published ? (
            <p className="text-sm text-mist">{draw.status === "cancelled" ? "No placements." :
              "Placements appear only after the draw is verified and published."}</p>
          ) : (
            <WinnerReveal draw={draw} results={results} />
          )}
        </aside>
      </div>

      {published ? (
        <section className="mt-8">
          <VerificationBlock draw={draw} results={results} />
        </section>
      ) : null}
    </main>
  );
}
