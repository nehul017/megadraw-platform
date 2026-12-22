import { ArrowLeft, CalendarClock, ShieldCheck, Trophy, Users } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { DemoCreditNotice, JoiningFeeCard, PrizePoolCard, WinnerDistribution } from "@/components/casino/finance-cards";
import { PlayerAvatar } from "@/components/casino/player-avatar";
import { Badge } from "@/components/ui/badge";
import { FriendlyDate } from "@/components/ui/friendly-date";
import { LiveCasinoTable } from "@/features/tables/live-casino-table";
import { LiveParticipants } from "@/features/tables/live-participants";
import { ParticipationPanel } from "@/features/tables/participation-flow";
import { formatDate } from "@/lib/format";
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

const categoryLabel: Record<string, string> = {
  classic: "Classic", high_roller: "High roller", vip: "VIP", community: "Community", special: "Special event",
};

export default async function TableDetailPage({ params }: Props) {
  const { slug } = await params;
  const [data, user] = await Promise.all([details(slug), getCurrentUser()]);
  const { table, latestDraw, recentDraws, participantCount, isJoined, economyStats, membership, allocations } = data;
  const participants = await getTableParticipants(slug, 60).catch(() => null);
  const economy = table.economy?.enabled ? table.economy : null;
  const latestPublished = recentDraws[0];
  const settledForLatest = latestPublished ? (allocations ?? []).filter((a) => a.drawId === latestPublished.draw.id) : [];

  return (
    <main className="velvet-backdrop min-h-screen">
      <div className="wrap py-8 sm:py-10">
        <Link href="/tables" className="inline-flex min-h-11 items-center gap-2 rounded-full border border-gold/25 bg-black/30 px-4 text-base font-bold text-gold hover:border-gold">
          <ArrowLeft size={18} /> Back to tables
        </Link>

        <header className="mt-5 flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap gap-2">
              <Badge tone={economy ? "gold" : "emerald"}>{economy ? "Demo credits" : "Free demo"}</Badge>
              {table.category && <Badge tone="violet">{categoryLabel[table.category] ?? table.category}</Badge>}
              {table.featured && <Badge tone="gold">Featured</Badge>}
              {table.isSample && <Badge tone="slate">Sample</Badge>}
              {isJoined && <Badge tone="emerald">You joined</Badge>}
            </div>
            <h1 className="mt-3 type-section wrap-anywhere">{table.name}</h1>
            <p className="mt-2 max-w-2xl text-lg leading-relaxed text-mist">{table.summary}</p>
          </div>
        </header>
        <dl className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            { label: "Entry Fee", icon: null, value: economy && Number(economy.joiningFee) ? <>{credits(economy.joiningFee)} <span className="text-base text-mist">credits</span></> : "Free", gold: true },
            { label: "Players", icon: <Users className="size-4" aria-hidden />, value: <>{participantCount} <span className="text-mist">/ {table.maxParticipants}</span></> },
            { label: "Winners", icon: <Trophy className="size-4" aria-hidden />, value: table.winnerCount, gold: true },
            { label: "Draw", icon: <CalendarClock className="size-4" aria-hidden />, value: <FriendlyDate value={table.drawScheduledAt} className="text-lg sm:text-xl" /> },
          ].map(({ label, icon, value, gold }) => (
            <div key={label} className="rounded-2xl border-2 border-gold/25 bg-black/35 px-4 py-3">
              <dt className="flex items-center gap-1.5 text-sm font-bold text-gold">{icon}{label}</dt>
              <dd className={`font-display mt-1 text-2xl font-semibold tabular-nums ${gold ? "text-gold-bright" : "text-paper"}`}>{value}</dd>
            </div>
          ))}
        </dl>

        <section aria-label="Casino table" className="relative mt-4 -mx-4 sm:mx-0">
          <LiveCasinoTable
            table={table}
            participants={participants}
            estimatedPool={economyStats?.estimatedPool ?? null}
            yourSeat={membership?.seatNumber ?? null}
            revealed={table.status === "completed" && Boolean(latestPublished)}
          />
        </section>

        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(340px,1fr)]">
          <div className="order-2 min-w-0 space-y-6 lg:order-1">
            {economy && (
              <div className="grid gap-4 md:grid-cols-2">
                <PrizePoolCard economy={economy} stats={economyStats} />
                <WinnerDistribution economy={economy} pool={economyStats?.estimatedPool}
                  final={settledForLatest.length ? settledForLatest.map((a) => ({ winnerNumber: a.winnerNumber, tier: a.tier, amount: a.amount })) : undefined} />
              </div>
            )}

            <article className="casino-panel space-y-4 rounded-2xl p-5 sm:p-7">
              {table.description && <p className="text-sm leading-6 whitespace-pre-line text-mist">{table.description}</p>}
              <h2 className="text-2xl font-semibold">Table rules</h2>
              <ul className="list-disc space-y-1.5 pl-5 text-base leading-7 text-mist marker:text-gold">
                <li>One seat per player.</li>
                <li>You can join or leave until joining closes.</li>
                {economy ? <li>Your entry fee and bids are held from your demo credits. They only go into the prize pot after the draw.</li> : <li>This is a free demo table. Prizes have no cash value.</li>}
                <li>Every seat has the same chance to win.</li>
              </ul>
              {table.eligibility && <p className="text-base leading-7 text-mist"><strong className="text-paper">Who can join:</strong> {table.eligibility}</p>}
              {table.rules && <p className="text-sm leading-6 whitespace-pre-line text-mist">{table.rules}</p>}
              <h2 className="flex items-center gap-2 border-t pt-5 font-semibold">
                <CalendarClock size={20} className="text-gold" /> <span className="text-xl">Important times</span> <span className="text-xs text-mist">UTC</span>
              </h2>
              <dl className="space-y-2 text-base">
                <div className="flex flex-wrap justify-between gap-2">
                  <dt className="text-mist">Joining opens</dt>
                  <dd>{table.registrationOpensAt ? utc(table.registrationOpensAt) : table.status === "upcoming" ? "To be announced" : "On publication"}</dd>
                </div>
                <div className="flex flex-wrap justify-between gap-2">
                  <dt className="text-mist">Joining closes</dt>
                  <dd>{utc(table.registrationClosesAt ?? table.drawScheduledAt)}</dd>
                </div>
                {economy?.bidding.enabled && economy.bidding.deadline && (
                  <div className="flex flex-wrap justify-between gap-2">
                    <dt className="text-mist">Bidding closes</dt><dd>{utc(economy.bidding.deadline)}</dd>
                  </div>
                )}
                <div className="flex flex-wrap justify-between gap-2">
                  <dt className="text-mist">Draw time</dt><dd>{utc(table.drawScheduledAt)}</dd>
                </div>
                {table.minParticipants ? (
                  <div className="flex flex-wrap justify-between gap-2">
                    <dt className="text-mist">Minimum players</dt><dd>{table.minParticipants} (if fewer join, the table is cancelled and you get your credits back)</dd>
                  </div>
                ) : null}
              </dl>
            </article>

            <section className="casino-panel rounded-2xl p-5" aria-labelledby="seat-list">
              <h2 id="seat-list" className="text-2xl font-semibold">Players at this table</h2>
              <p className="mt-1 text-sm text-mist">We only show each player&apos;s seat number and first initial.</p>
              <ul className="mt-4 flex flex-wrap items-center gap-3 text-sm text-mist">
                {!participants ? <li>The player list isn&apos;t available right now.</li> : !participants.length ? <li>No one has joined yet. Be the first!</li> : (
                  <>
                    {participants.map((p, i) => (
                      <li key={p.id} title={`Seat ${p.seatNumber ?? i + 1} · joined ${formatDate(p.joinedAt)}`} className="flex flex-col items-center gap-1">
                        <PlayerAvatar initial={p.displayInitial} color={p.avatarColor} size="sm"
                          ring={membership?.seatNumber === (p.seatNumber ?? i + 1) ? "accent" : null} />
                        <span className="text-[10px]">#{p.seatNumber ?? i + 1}</span>
                      </li>
                    ))}
                    {participantCount > participants.length && <li>+{participantCount - participants.length} more</li>}
                  </>
                )}
              </ul>
            </section>
          </div>

          <aside className="order-1 space-y-5 lg:sticky lg:top-24 lg:order-2">
            {economy ? (
              <>
                <LiveParticipants table={table} joined={isJoined} signedIn={!!user}
                  note="Demo credits only. No real money, crypto, deposits or withdrawals."
                  action={<ParticipationPanel table={table} economy={economy} membership={membership ?? null} signedIn={!!user} />} />
                <JoiningFeeCard economy={economy} />
                <DemoCreditNotice />
              </>
            ) : (
              <LiveParticipants table={table} joined={isJoined} signedIn={!!user} />
            )}
            <section className="casino-panel space-y-3 rounded-2xl p-5">
              <h2 className="flex items-center gap-2 text-xl font-semibold"><Trophy size={20} className="text-gold" /> Draw &amp; results</h2>
              {latestDraw && (
                <>
                  <Link href={`/draws/${latestDraw.id}`} className="flex min-h-11 items-center justify-center rounded-2xl border-2 border-accent/40 bg-accent/10 px-4 text-base font-bold text-accent hover:border-accent">
                    Follow the draw →
                  </Link>
                  <details className="group rounded-xl border border-line-soft p-3 text-sm">
                    <summary className="flex cursor-pointer items-center gap-2 font-semibold text-mist"><ShieldCheck size={16} className="text-accent" /> Fairness check (advanced)</summary>
                    <p className="mt-2 text-xs text-mist">Draw {latestDraw.identifier}. This code is locked in before the draw so the result can be checked afterwards.</p>
                    <code className="mt-2 block rounded-xl bg-ink-2 p-3 text-xs leading-5 break-all">{latestDraw.seedCommitment}</code>
                  </details>
                </>
              )}
              {recentDraws.map(({ draw, winners }) => (
                <div key={draw.id} className="border-t pt-3 text-base">
                  <Link href={`/draws/${draw.id}`} className="flex items-center gap-1.5 font-bold text-gold hover:underline"><Trophy className="size-4" />See the winners →</Link>
                  <p className="mt-1 text-sm text-mist">{winners.length} {winners.length === 1 ? "winner" : "winners"} · {draw.publishedAt && utc(draw.publishedAt)} UTC</p>
                </div>
              ))}
              {!latestDraw && !recentDraws.length && <p className="text-base text-mist">No results yet. Check back after the draw.</p>}
            </section>
          </aside>
        </div>
      </div>
    </main>
  );
}
