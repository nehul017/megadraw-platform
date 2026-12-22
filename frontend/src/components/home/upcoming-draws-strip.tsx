import { ArrowRight, CalendarClock, CalendarX2, CloudOff, Trophy } from "lucide-react";
import { SectionHeading } from "@/components/home/section-heading";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Countdown } from "@/components/ui/countdown";
import { EmptyState } from "@/components/ui/empty-state";
import { FriendlyDate } from "@/components/ui/friendly-date";
import { Reveal } from "@/components/ui/reveal";
import { getUpcomingDraws } from "@/services/tables";
import type { PublicDraw } from "@/types/table";

function drawStatus(draw: PublicDraw, now: number): { label: string; tone: BadgeTone; live: boolean } {
  const future = new Date(draw.scheduledAt).getTime() > now;
  switch (draw.status) {
    case "scheduled":
      return future ? { label: "Coming up", tone: "emerald", live: true } : { label: "Results coming soon", tone: "gold", live: false };
    case "locked":
      return { label: "Joining closed", tone: "violet", live: future };
    case "processing":
      return { label: "Drawing now", tone: "violet", live: false };
    default:
      return { label: draw.status, tone: "slate", live: false };
  }
}

export async function UpcomingDrawsStrip() {
  const upcoming = await getUpcomingDraws(4).catch(() => null);
  // eslint-disable-next-line react-hooks/purity -- request-time snapshot; the page is dynamic.
  const now = Date.now();

  return (
    <section id="draws" className="home-section relative scroll-mt-24 border-y-2 border-gold/15 bg-[linear-gradient(180deg,rgb(30_14_52/55%),rgb(6_14_11/70%))]">
      <div aria-hidden className="marquee-lights absolute inset-x-0 top-0 opacity-50" />
      <div className="home-wrap">
        <SectionHeading
          eyebrow="Next draws"
          title={<>When is the <span className="gold-text">next draw?</span></>}
          description="Every table has its own draw time. Watch the clock and get ready."
          action={
            <ButtonLink href="/draws" variant="goldOutline" size="lg">
              All Draws <ArrowRight className="size-5" />
            </ButtonLink>
          }
        />

        {upcoming === null ? (
          <Reveal className="mt-12">
            <EmptyState icon={CloudOff} title="Draw times are not available" description="We couldn’t load the draw times. Please try again in a moment." />
          </Reveal>
        ) : upcoming.length === 0 ? (
          <Reveal className="mt-12">
            <EmptyState
              icon={CalendarX2}
              title="No draws coming up right now"
              description="New draws appear here as soon as a table gets a draw time."
              action={<ButtonLink href="/tables" variant="gold">Explore Tables</ButtonLink>}
            />
          </Reveal>
        ) : (
          <div className="mt-12 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {upcoming.map((draw, index) => {
              const status = drawStatus(draw, now);
              return (
                <Reveal key={draw.id} delay={index * 0.07} className="h-full">
                  <article className="game-card flex h-full flex-col rounded-[1.75rem] p-6 hover:-translate-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge tone={status.tone} pulse={status.live}>{status.label}</Badge>
                      {draw.isSample && <Badge tone="slate">Sample</Badge>}
                    </div>
                    <h3 className="mt-4 text-2xl font-semibold">{draw.tableName}</h3>

                    <div className="mt-4 rounded-2xl border-2 border-accent/30 bg-black/35 px-4 py-4 text-center">
                      {status.live ? (
                        <>
                          <p className="text-sm font-extrabold tracking-wider text-accent uppercase">Draw starts in</p>
                          <Countdown target={draw.scheduledAt} compact className="mt-1 block text-3xl! font-bold" />
                        </>
                      ) : (
                        <p className="font-display text-xl font-semibold text-gold-bright">{status.label}</p>
                      )}
                    </div>

                    <dl className="mt-4 space-y-2 text-base">
                      <div className="flex items-center justify-between gap-3">
                        <dt className="flex items-center gap-2 text-mist"><CalendarClock className="size-4 text-gold" aria-hidden /> Draw</dt>
                        <dd className="text-right font-bold"><FriendlyDate value={draw.scheduledAt} /></dd>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <dt className="flex items-center gap-2 text-mist"><Trophy className="size-4 text-gold" aria-hidden /> Winners</dt>
                        <dd className="font-bold text-gold-bright">{draw.winnerCount}</dd>
                      </div>
                    </dl>

                    <div className="min-h-4 flex-1" />
                    <ButtonLink href={`/draws/${draw.id}`} variant="emerald" size="lg" className="mt-4 w-full">
                      Follow This Draw
                    </ButtonLink>
                  </article>
                </Reveal>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
