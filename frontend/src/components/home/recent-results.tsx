import { ArrowRight, BadgeCheck, CloudOff, FileSearch, Trophy } from "lucide-react";
import { SectionHeading } from "@/components/home/section-heading";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Reveal } from "@/components/ui/reveal";
import { formatDate } from "@/lib/format";
import { getDraw, getDrawHistory } from "@/services/tables";

async function loadResults() {
  const history = await getDrawHistory(4).catch(() => null);
  if (!history) return null;
  const published = history.filter((draw) => draw.status === "published").slice(0, 4);
  return Promise.all(
    published.map(async (draw) => {
      const detail = await getDraw(draw.id).catch(() => null);
      return { draw, publishedWinners: detail ? detail.results.length : null };
    }),
  );
}

export async function RecentResults() {
  const results = await loadResults();

  return (
    <section id="results" className="home-section relative scroll-mt-24">
      <div className="home-wrap">
        <SectionHeading
          eyebrow="Results"
          title={<>Latest <span className="gold-text">winners</span></>}
          description="After every draw the winners are posted here for everyone to see."
          action={
            <ButtonLink href="/draws#history" variant="goldOutline" size="lg">
              All Results <ArrowRight className="size-5" />
            </ButtonLink>
          }
        />

        {results === null ? (
          <Reveal className="mt-12">
            <EmptyState icon={CloudOff} title="Results are not available" description="We couldn’t load the results. Please try again in a moment." />
          </Reveal>
        ) : results.length === 0 ? (
          <Reveal className="mt-12">
            <EmptyState
              icon={FileSearch}
              title="No results yet"
              description="Results appear here as soon as the first draw is finished."
              action={<ButtonLink href="/draws" variant="outline">See upcoming draws</ButtonLink>}
            />
          </Reveal>
        ) : (
          <div className="mt-12 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {results.map(({ draw, publishedWinners }, index) => {
              const completed = draw.publishedAt ?? draw.executedAt;
              return (
                <Reveal key={draw.id} delay={index * 0.06} className="h-full">
                  <article className="game-card flex h-full flex-col items-center rounded-[1.75rem] p-6 text-center hover:-translate-y-1">
                    <span className="grid size-16 place-items-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#fff3c4,#f2c75a_45%,#a8761f)] text-[#3a2405] shadow-[0_0_30px_rgb(242_199_90/35%)]">
                      <Trophy className="size-8" aria-hidden />
                    </span>
                    <h3 className="mt-4 text-2xl font-semibold">{draw.tableName}</h3>
                    <p className="mt-1 text-base text-mist">{completed ? `Finished ${formatDate(completed)}` : "Finished"}</p>
                    <p className="font-display mt-4 text-4xl font-bold text-gold-bright">{publishedWinners ?? "—"}</p>
                    <p className="text-base font-bold text-paper">{publishedWinners === 1 ? "winner announced" : "winners announced"}</p>
                    <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                      {draw.verifiedAt || draw.seedReveal ? (
                        <Badge tone="emerald"><BadgeCheck className="size-3.5" aria-hidden /> Fairness checked</Badge>
                      ) : null}
                      {draw.isSample && <Badge tone="slate">Sample</Badge>}
                    </div>
                    <div className="min-h-4 flex-1" />
                    <ButtonLink href={`/draws/${draw.id}`} variant="goldOutline" size="lg" className="mt-5 w-full">
                      See Winners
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
