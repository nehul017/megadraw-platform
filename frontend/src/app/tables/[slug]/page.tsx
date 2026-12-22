import { ArrowLeft, CalendarClock, ShieldCheck, Trophy, Tv } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache, type ReactNode } from "react";
import { DigitalChip } from "@/components/casino/digital-chip";
import { DemoCreditNotice, JoiningFeeCard, PrizePoolCard, WinnerDistribution } from "@/components/casino/finance-cards";
import { PlayerAvatar } from "@/components/casino/player-avatar";
import { RoomImage } from "@/components/casino/table-poster";
import { StatusBadge } from "@/components/tables/status-badge";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { FriendlyDate } from "@/components/ui/friendly-date";
import { LiveCasinoTable } from "@/features/tables/live-casino-table";
import { LiveParticipants } from "@/features/tables/live-participants";
import { ParticipationPanel } from "@/features/tables/participation-flow";
import { formatDate } from "@/lib/format";
import { categoryLabels, feeOf, roomOf } from "@/lib/rooms";
import { ApiError } from "@/services/api-error";
import { getCurrentUser } from "@/services/auth";
import { getTable, getTableParticipants } from "@/services/tables";
import { credits } from "@/types/finance";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };
const details = cache(async (slug: string) => {
  if (!/^[a-z0-9-]{1,80}$/.test(slug)) notFound();
  try {
    return await getTable(slug);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
});

export async function generateMetadata({ params }: Props) {
  const { table } = await details((await params).slug);
  return {
    title: table.name, description: table.summary,
    ...(table.visibility === "unlisted" && { robots: { index: false, follow: false } }),
  };
}

function utc(value: string) {
  return new Date(value).toLocaleString("en-GB", {
    dateStyle: "medium", timeStyle: "short", timeZone: "UTC",
  });
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0 px-4 py-3 sm:px-5">
      <dt className="text-sm text-paper/70">{label}</dt>
      <dd className="mt-0.5 text-lg leading-tight font-extrabold text-paper sm:text-xl">{children}</dd>
    </div>
  );
}

function When({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap justify-between gap-x-6 gap-y-1 py-2.5">
      <dt className="text-mist">{label}</dt><dd className="font-semibold">{children}</dd>
    </div>
  );
}

export default async function TableDetailPage({ params }: Props) {
  const { slug } = await params;
  const [data, user] = await Promise.all([details(slug), getCurrentUser()]);
  const { table, latestDraw, recentDraws, participantCount, isJoined, economyStats, membership, allocations } = data;
  const participants = await getTableParticipants(slug, 60).catch(() => null);
  const economy = table.economy?.enabled ? table.economy : null;
  const latestPublished = recentDraws[0];
  const settledForLatest = latestPublished ? (allocations ?? []).filter((a) => a.drawId === latestPublished.draw.id) : [];

  const fee = feeOf(table);

  return (
    <main data-room={roomOf(table)} className="wrap pt-4 lg:pt-5">
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem] 2xl:grid-cols-[minmax(0,1fr)_23rem]">
        <section aria-label="Casino table" className="room-frame rounded-xl border border-gold/30">
          <div aria-hidden className="absolute inset-0 -z-10 overflow-hidden">
            <RoomImage table={table} sizes="50vw" eager className="scale-125 opacity-45 blur-xl" />
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_60%_at_50%_45%,transparent,var(--room-deep))]" />
          </div>
          <header className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 p-4 sm:p-5">
            <div className="min-w-0">
              <Link href="/tables" className="inline-flex min-h-11 items-center gap-2 font-semibold text-gold-bright hover:text-paper">
                <ArrowLeft className="size-4.5" aria-hidden /> All tables
              </Link>
              <h1 className="type-page wrap-anywhere">{table.name}</h1>
              <p className="mt-1.5 max-w-2xl text-paper/80">{table.summary}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <StatusBadge status={table.status} />
              {table.category && <Badge tone={table.category === "vip" ? "gold" : "slate"}>{categoryLabels[table.category]}</Badge>}
              {table.isSample && <Badge tone="slate">Sample</Badge>}
              {isJoined && <Badge tone="gold">You joined</Badge>}
            </div>
          </header>
          <LiveCasinoTable
            table={table}
            participants={participants}
            estimatedPool={economyStats?.estimatedPool ?? null}
            yourSeat={membership?.seatNumber ?? null}
            revealed={table.status === "completed" && Boolean(latestPublished)}
          />
          <dl className="mt-4 grid grid-cols-2 border-t border-gold/25 bg-black/50 sm:grid-cols-4 sm:divide-x sm:divide-gold/15">
            <Fact label="Entry fee">
              <span className="flex items-center gap-2 text-gold-bright"><DigitalChip size={26} tone={fee ? "gold" : "emerald"} />{fee ? <span>{credits(fee)} <span className="text-sm font-semibold text-paper/75">credits</span></span> : "Free"}</span>
            </Fact>
            <Fact label="Players">{participantCount} of {table.maxParticipants}</Fact>
            <Fact label="Winners">{table.winnerCount}</Fact>
            <Fact label="Draw"><FriendlyDate value={table.drawScheduledAt} className="text-base sm:text-lg" /></Fact>
          </dl>
        </section>

        <aside className="space-y-4 lg:sticky lg:top-[calc(var(--topbar)+1.25rem)]">
          {economy ? (
            <LiveParticipants table={table} joined={isJoined} signedIn={!!user}
              note="Demo credits only. No real money, crypto, deposits or withdrawals."
              action={<ParticipationPanel table={table} economy={economy} membership={membership ?? null} signedIn={!!user} />} />
          ) : (
            <LiveParticipants table={table} joined={isJoined} signedIn={!!user} />
          )}
          {latestDraw && (
            <ButtonLink href={`/draws/${latestDraw.id}`} variant="violet" size="lg" className="w-full">
              <Tv className="size-5" aria-hidden /> Watch the draw
            </ButtonLink>
          )}
        </aside>
      </div>

      {economy && (
        <section aria-label="Prizes and fees" className="mt-4 grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
          <PrizePoolCard economy={economy} stats={economyStats} />
          <WinnerDistribution economy={economy} pool={economyStats?.estimatedPool}
            final={settledForLatest.length ? settledForLatest.map((a) => ({ winnerNumber: a.winnerNumber, tier: a.tier, amount: a.amount })) : undefined} />
          <div className="space-y-4 md:max-xl:col-span-2">
            <JoiningFeeCard economy={economy} />
            <DemoCreditNotice />
          </div>
        </section>
      )}

      <div className="mt-4 grid items-start gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <article className="casino-panel rounded-xl p-5 sm:p-6">
          <h2 className="type-section">Table rules</h2>
          {table.description && <p className="mt-3 max-w-prose leading-7 whitespace-pre-line text-mist">{table.description}</p>}
          <ul className="mt-3 max-w-prose list-disc space-y-1.5 pl-5 leading-7 marker:text-gold">
            <li>One seat per player.</li>
            <li>You can join or leave until joining closes.</li>
            {economy ? <li>Your entry fee and bids are held from your demo credits. They only go into the prize pot after the draw.</li> : <li>This is a free demo table. Prizes have no cash value.</li>}
            <li>Every seat has the same chance to win.</li>
          </ul>
          {table.eligibility && <p className="mt-3 max-w-prose leading-7 text-mist"><strong className="text-paper">Who can join:</strong> {table.eligibility}</p>}
          {table.rules && <p className="mt-3 max-w-prose leading-7 whitespace-pre-line text-mist">{table.rules}</p>}
          <h2 className="mt-6 flex items-center gap-2 border-t pt-5 type-section">
            <CalendarClock className="size-5 text-gold" aria-hidden /> Important times <span className="text-sm font-semibold text-mist">UTC</span>
          </h2>
          <dl className="mt-2 divide-y">
            <When label="Joining opens">{table.registrationOpensAt ? utc(table.registrationOpensAt) : table.status === "upcoming" ? "To be announced" : "On publication"}</When>
            <When label="Joining closes">{utc(table.registrationClosesAt ?? table.drawScheduledAt)}</When>
            {economy?.bidding.enabled && economy.bidding.deadline && <When label="Bidding closes">{utc(economy.bidding.deadline)}</When>}
            <When label="Draw time">{utc(table.drawScheduledAt)}</When>
            {table.minParticipants ? <When label="Minimum players">{table.minParticipants} (if fewer join, the table is cancelled and you get your credits back)</When> : null}
          </dl>
        </article>

        <div className="space-y-4">
          <section className="casino-panel rounded-xl p-5 sm:p-6" aria-labelledby="seat-list">
            <h2 id="seat-list" className="type-section">Players at this table</h2>
            <p className="mt-1.5 text-mist">Only a seat number and first initial are shown.</p>
            <ul className="mt-4 flex flex-wrap items-center gap-3 text-mist">
              {!participants ? <li>The player list isn&apos;t available right now.</li> : !participants.length ? <li>No one has joined yet. Be the first!</li> : (
                <>
                  {participants.map((p, i) => (
                    <li key={p.id} title={`Seat ${p.seatNumber ?? i + 1}, joined ${formatDate(p.joinedAt)}`} className="flex flex-col items-center gap-1">
                      <PlayerAvatar initial={p.displayInitial} color={p.avatarColor} size="sm"
                        ring={membership?.seatNumber === (p.seatNumber ?? i + 1) ? "accent" : null} />
                      <span className="text-xs">#{p.seatNumber ?? i + 1}</span>
                    </li>
                  ))}
                  {participantCount > participants.length && <li>+{participantCount - participants.length} more</li>}
                </>
              )}
            </ul>
          </section>

          <section className="casino-panel rounded-xl p-5 sm:p-6">
            <h2 className="flex items-center gap-2 type-section"><Trophy className="size-5 text-gold" aria-hidden /> Draw and results</h2>
            {recentDraws.map(({ draw, winners }) => (
              <div key={draw.id} className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t pt-3">
                <p className="text-mist">{winners.length} {winners.length === 1 ? "winner" : "winners"}, {draw.publishedAt && utc(draw.publishedAt)} UTC</p>
                <Link href={`/draws/${draw.id}`} className="font-bold text-gold-bright hover:underline">See the winners</Link>
              </div>
            ))}
            {!recentDraws.length && <p className="mt-3 text-mist">No results yet. Winners appear here after the draw.</p>}
            {latestDraw && (
              <details className="mt-4 rounded-lg border bg-black/25 px-4">
                <summary className="flex min-h-12 items-center gap-2 font-semibold"><ShieldCheck className="size-5 text-accent" aria-hidden /> How this draw is kept fair</summary>
                <p className="mt-1 text-mist">Draw {latestDraw.identifier}. This code is locked in before the draw so anyone can check the result afterwards.</p>
                <code className="my-3 block rounded-lg bg-ink-2 p-3 text-xs leading-5 break-all">{latestDraw.seedCommitment}</code>
              </details>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
