import { ArrowRight, CloudOff, LayoutGrid } from "lucide-react";
import { CasinoTableCard } from "@/components/casino/casino-table-card";
import { SectionHeading } from "@/components/home/section-heading";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Reveal } from "@/components/ui/reveal";
import { getTablesList } from "@/services/tables";
import type { TableEconomy } from "@/types/finance";
import type { PublicTable } from "@/types/table";

function exampleEconomy(fee: string, minBid: string, maxBid: string, winners: number): TableEconomy {
  return {
    currency: "DEMO_CREDIT",
    enabled: true,
    joiningFee: fee,
    bidding: { enabled: true, minBid, maxBid, defaultBid: minBid, increment: "1.00", maxBidsPerUser: 1, deadline: null },
    payout: { deductionPercent: 0, deductionLabel: "", tiers: [{ fromRank: 1, toRank: winners, percent: 100 }] },
    winnerSelection: "uniform_csprng",
    tiePolicy: "unique_positions",
    publication: "manual_after_verification",
  };
}

function example(id: string, name: string, capacity: number, fee: string, minBid: string, maxBid: string, winners: number, shape: PublicTable["shape"], theme: PublicTable["theme"], category: PublicTable["category"]): PublicTable {
  return {
    id, name, slug: id, summary: "", maxParticipants: capacity, currentParticipants: 0, winnerCount: winners,
    status: "upcoming", registrationOpen: false, drawScheduledAt: "", isSample: true, shape, theme, category,
    economy: exampleEconomy(fee, minBid, maxBid, winners),
  };
}

// Layout placeholders for local development only; never rendered in production builds.
const developmentExamples: PublicTable[] = [
  example("example-classic", "MegaDraw Classic", 100, "100.00", "50.00", "1000.00", 30, "oval", "emerald", "classic"),
  example("example-vip", "MegaDraw VIP", 50, "250.00", "100.00", "2500.00", 10, "vip", "royal", "vip"),
  example("example-royal", "MegaDraw Royal", 200, "50.00", "25.00", "500.00", 40, "circle", "gold", "special"),
];

async function loadTables() {
  const [featured, available, all] = await Promise.all([
    getTablesList({ pageSize: 3, featured: true }).catch(() => null),
    getTablesList({ pageSize: 3, available: true }).catch(() => null),
    getTablesList({ pageSize: 6 }).catch(() => null),
  ]);
  if (!featured && !available && !all) return null;
  const merged = [...(featured ?? []), ...(available ?? []), ...(all ?? [])];
  return Array.from(new Map(merged.map((table) => [table.id, table])).values()).slice(0, 3);
}

export async function FeaturedTables() {
  const tables = await loadTables();
  const showExamples = tables?.length === 0 && process.env.NODE_ENV !== "production";
  const items = showExamples ? developmentExamples : tables ?? [];

  return (
    <section id="tables" className="home-section relative scroll-mt-20">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 gold-hairline" />
      <div className="home-wrap">
        <SectionHeading
          eyebrow="Play tables"
          title={<>Choose your <span className="gold-text">table</span></>}
          description="Every table shows the entry fee, how many players have joined and when the draw happens. Found one you like? Press Join Table."
          action={
            <ButtonLink href="/tables" variant="goldOutline" size="lg" className="hidden md:inline-flex">
              See All Tables <ArrowRight className="size-5" />
            </ButtonLink>
          }
        />

        {tables === null ? (
          <Reveal className="mt-12">
            <EmptyState icon={CloudOff} title="Tables are taking a break" description="We couldn’t load the tables right now. Please try again in a moment." />
          </Reveal>
        ) : items.length === 0 ? (
          <Reveal className="mt-12">
            <EmptyState
              icon={LayoutGrid}
              title="New tables are coming soon"
              description="Check back shortly. Tables appear here as soon as they open."
            />
          </Reveal>
        ) : (
          <>
            {showExamples && (
              <p className="mt-8 rounded-xl border border-gold/25 bg-gold/5 px-4 py-3 text-sm text-gold">
                Development examples: the API returned no tables, so these placeholder configurations are shown for layout
                only. They are not real tables or opportunities.
              </p>
            )}
            <div className="snap-carousel -mx-4 mt-12 flex snap-x snap-mandatory gap-5 overflow-x-auto px-4 pb-4 md:mx-0 md:grid md:grid-cols-2 md:overflow-visible md:px-0 md:pb-0 lg:grid-cols-3 lg:gap-6">
              {items.map((table, index) => (
                <Reveal
                  key={table.id}
                  delay={index * 0.08}
                  className="w-[86%] max-w-sm shrink-0 snap-center md:w-auto md:max-w-none"
                >
                  <CasinoTableCard table={table} example={showExamples} />
                </Reveal>
              ))}
            </div>
          </>
        )}

        <div className="mt-10 flex justify-center md:hidden">
          <ButtonLink href="/tables" variant="goldOutline" size="xl" className="w-full max-w-sm">
            See All Tables <ArrowRight className="size-5" />
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
