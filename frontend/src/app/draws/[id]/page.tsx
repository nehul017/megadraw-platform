import { ArrowLeft, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DrawAnimation } from "@/components/casino/draw-animation";
import { DrawTheatre } from "@/components/casino/draw-theatre";
import { PrizePoolCard, WinnerDistribution } from "@/components/casino/finance-cards";
import { drawStatusLabels } from "@/components/lobby/draw-board";
import { Badge } from "@/components/ui/badge";
import { DrawClock, WinnerReveal } from "@/features/draws/draw-stage";
import { VerificationBlock } from "@/features/draws/verification-report";
import { formatDateTime } from "@/lib/format";
import { ApiError } from "@/services/api";
import { getDraw } from "@/services/tables";
import { credits } from "@/types/finance";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!/^[a-f0-9]{24}$/i.test(id)) return { title: "Draw" };
  try {
    const { draw } = await getDraw(id);
    return { title: `Draw ${draw.identifier}` };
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

  const status = drawStatusLabels[draw.status];
  const facts: [string, React.ReactNode][] = [
    ["Draw time", formatDateTime(draw.scheduledAt)],
    ["Result posted", draw.publishedAt ? formatDateTime(draw.publishedAt) : draw.status === "cancelled" ? "Cancelled" : "Not yet"],
    ["Winners", draw.winnerCount],
    ["Players in the draw", draw.participantsSnapshotCount || "Counted when seats lock"],
    ["Draw number", <span key="id" className="break-all">{draw.identifier}</span>],
  ];
  const header = (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <Link href="/draws" className="inline-flex min-h-11 items-center gap-2 font-semibold text-gold-bright hover:text-paper">
          <ArrowLeft className="size-4.5" aria-hidden /> Draw room
        </Link>
        <h1 className="type-page wrap-anywhere">
          {table ? <Link href={`/tables/${table.slug}`} className="hover:text-gold-bright">{table.name}</Link> : draw.tableName}
        </h1>
      </div>
      <div className="flex gap-2 pt-2">
        <Badge tone={status.tone}>{status.label}</Badge>
        {draw.isSample && <Badge tone="slate">Sample</Badge>}
      </div>
    </div>
  );

  return (
    <main className="wrap pt-4 lg:pt-5">
      {reveal.length > 0 ? <DrawAnimation items={reveal} header={header} /> : (
        <DrawTheatre header={header}>
          {published ? <p className="type-table-title">Winners have been posted</p> : <DrawClock draw={draw} live size="lg" />}
        </DrawTheatre>
      )}

      <div className="mt-4 grid items-start gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <section className="casino-panel rounded-xl p-5 sm:p-6">
          <h2 className="mb-4 type-section">{published ? "Winners" : "What happens next"}</h2>
          {published ? <WinnerReveal draw={draw} results={results} amounts={amountByPlacement} /> : (
            <p className="max-w-prose leading-7 text-mist">{draw.status === "cancelled"
              ? "This draw was cancelled, so there are no winners."
              : "When the clock reaches zero, seats lock and the draw runs on our server. Winners appear here once the result has been checked and posted."}</p>
          )}
        </section>
        <section className="casino-panel rounded-xl p-5 sm:p-6">
          <h2 className="type-section">Draw details</h2>
          <dl className="mt-2 divide-y">
            {facts.map(([label, value]) => (
              <div key={label} className="flex flex-wrap justify-between gap-x-6 gap-y-1 py-2.5">
                <dt className="text-mist">{label}</dt><dd className="text-right font-bold">{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>

      {economy?.enabled && (
        <div className="mt-4 grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
          {settlement ? <PrizePoolCard economy={economy} final={settlement} /> : (
            <section className="room-felt rounded-xl border border-gold/45 p-5 sm:p-6">
              <h2 className="type-section">Prize pot</h2>
              <p className="mt-3 leading-7 text-paper/85">
                {draw.status === "cancelled" ? "The draw was cancelled. Reserved entry fees and bids were returned to members’ wallets."
                  : "The pot is worked out by the server after the result is checked and posted. No amounts are final until then."}
              </p>
            </section>
          )}
          <WinnerDistribution economy={economy}
            final={(allocations ?? []).map((a) => ({ winnerNumber: a.winnerNumber, tier: a.tier, amount: a.amount }))} />
          {settlement && (
            <section className="casino-panel rounded-xl p-5 sm:p-6 md:max-xl:col-span-2">
              <h2 className="type-section">Settlement record</h2>
              <dl className="mt-2 divide-y">
                {([["Entries captured", settlement.capturedEntries], ["Entries released", settlement.releasedEntries],
                  ["Allocated", credits(settlement.allocated)], ["Rounding remainder", credits(settlement.roundingRemainder)]] as const).map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-4 py-2.5"><dt className="text-mist">{label}</dt><dd className="font-bold">{value}</dd></div>
                ))}
              </dl>
              <p className="mt-3 text-xs break-all text-mist">Settlement hash {settlement.verificationHash}</p>
              <p className="mt-3 text-sm text-mist">Demo credits only. Amounts were credited to internal demo wallets; no money or crypto was paid out.</p>
            </section>
          )}
        </div>
      )}

      <div className="mt-4 grid items-start gap-4 lg:grid-cols-2">
        {published && <VerificationBlock draw={draw} results={results} />}
        <section className="casino-panel rounded-xl p-5 sm:p-6">
          <h2 className="flex items-center gap-2 type-section"><ShieldCheck className="size-6 text-accent" aria-hidden /> Locked before the draw</h2>
          <p className="mt-3 max-w-prose leading-7 text-mist">
            We publish this code before the draw. Afterwards the secret behind it is revealed, so anyone can confirm nothing was changed.
          </p>
          <p className="mt-4 font-semibold">Public code</p>
          <code className="mt-1 block rounded-lg border bg-black/40 p-3 text-xs leading-5 break-all">{draw.seedCommitment || "Not available for this draw"}</code>
          <p className="mt-4 font-semibold">{published && draw.seedReveal ? "Revealed secret" : "Secret is sealed"}</p>
          {published && draw.seedReveal
            ? <code className="mt-1 block rounded-lg border border-accent/35 bg-black/40 p-3 text-xs leading-5 break-all">{draw.seedReveal}</code>
            : <p className="mt-1 text-mist">{draw.status === "cancelled" ? "It will stay sealed." : published ? "This sample draw has no published secret." : "It stays private until the result is posted."}</p>}
        </section>
      </div>
    </main>
  );
}
