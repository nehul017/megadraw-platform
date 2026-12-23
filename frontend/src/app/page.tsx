import { ArrowRight, CalendarClock, Clover, Trophy } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { FaqList } from "@/components/guide/faq-list";
import { HousePromises } from "@/components/guide/house-promises";
import { HowToPlay } from "@/components/guide/how-to-play";
import { DrawBoard } from "@/components/lobby/draw-board";
import { Notices } from "@/components/lobby/notices";
import { WinnersWall } from "@/components/lobby/winners-wall";
import { TablePoster } from "@/components/casino/table-poster";
import { Entrance } from "@/components/public/entrance";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { requestTime } from "@/lib/request-time";
import { floorOrder } from "@/lib/rooms";
import { getContent } from "@/services/content";
import { currentUser } from "@/services/session";
import { getTables, getUpcomingDraws, getWinners } from "@/services/tables";

function Heading({ title, text, href, link }: { title: string; text: string; href?: string; link?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
      <div>
        <h2 className="type-page">{title}</h2>
        <p className="mt-2 max-w-2xl text-lg leading-relaxed text-mist">{text}</p>
      </div>
      {href && (
        <Link href={href} className="inline-flex min-h-11 items-center gap-2 font-bold text-gold-bright underline-offset-4 hover:underline">
          {link} <ArrowRight className="size-4.5" aria-hidden />
        </Link>
      )}
    </header>
  );
}

/** Public homepage. Members already have a seat, so they go straight to the lobby. */
export default async function HomePage() {
  if (await currentUser()) redirect("/lobby");
  const [content, catalog, draws, winners] = await Promise.all([
    getContent(),
    getTables({ pageSize: 24, sort: "soonest" }).catch(() => null),
    getUpcomingDraws(5).catch(() => null),
    getWinners(4).catch(() => null),
  ]);
  const now = requestTime();
  const entries = content?.entries ?? [];
  const tables = floorOrder(catalog?.items ?? []).slice(0, 5);
  const next = draws?.find((draw) => draw.status === "scheduled" && Date.parse(draw.scheduledAt) > now);

  return (
    <main>
      <Entrance next={next} />

      <div className="wrap">
        <Notices
          banner={entries.find((entry) => entry.kind === "banner")}
          announcement={content?.announcement}
          news={entries.filter((entry) => entry.kind === "announcement").slice(0, 3)}
        />

        <section className="pt-8 lg:pt-10">
          <Heading title="Featured tables" text="Every table shows its fee, seats, bids and draw clock. Have a look inside, no account needed." href="/tables" link="All tables" />
          {tables.length ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {tables.map((table) => <TablePoster key={table.id} table={table} />)}
            </div>
          ) : (
            <EmptyState icon={Clover} title={catalog ? "The tables are being set" : "Tables are taking a break"}
              description={catalog ? "New tables appear here as soon as they are published." : "Please try again in a moment."} />
          )}
        </section>

        <section className="pt-10 lg:pt-12">
          <Heading title="How it works" text="Four steps. If you can pick a seat, you can play." href="/how-it-works" link="Full guide" />
          <HowToPlay />
        </section>
      </div>

      <section className="relative isolate mt-16 overflow-hidden border-y border-gold/25 bg-black lg:mt-24">
        <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-72 lg:inset-y-0 lg:left-[38%] lg:h-auto">
          <Image src="/art/rooms/stage-draw.webp" alt="" fill sizes="(min-width: 1024px) 62vw, 100vw" className="object-cover object-[50%_40%]" />
          <div className="absolute inset-0 bg-[linear-gradient(0deg,#000,transparent_60%)] lg:bg-[linear-gradient(90deg,#000,transparent_42%)]" />
        </div>
        <div className="wrap pt-60 pb-10 lg:grid lg:min-h-[38rem] lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-center lg:py-16">
          <div>
            <Heading title="Upcoming draws" text="Each draw runs at its posted time. Anyone can watch." href="/draws" link="Draw room" />
            {draws?.length ? <DrawBoard draws={draws} now={now} /> : (
              <EmptyState icon={CalendarClock} title={draws ? "No draws on the board" : "The board is offline"}
                description={draws ? "New tables post their draw time automatically." : "Please try again in a moment."} />
            )}
          </div>
        </div>
      </section>

      <div className="wrap">
        <section className="pt-16 lg:pt-24">
          <Heading title="Recent winners" text="Posted after every draw. Real names stay private." href="/winners" link="All winners" />
          {winners?.length ? <WinnersWall winners={winners} /> : (
            <EmptyState icon={Trophy} title="The wall is waiting" description="Winners go up here after the first published draw." />
          )}
        </section>

        <section className="grid items-center gap-8 pt-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] lg:gap-14 lg:pt-24">
          <div>
            <h2 className="type-page">A casino floor without the guesswork</h2>
            <p className="mt-4 text-lg leading-relaxed text-mist">
              Every table shows its entry fee, its seats and how many people will win before you sit down. When joining closes the
              seats are locked, and the draw picks the winners at random.
            </p>
            <p className="mt-4 text-lg leading-relaxed text-mist">
              Everything runs on demo credits, which are free and have no cash value. MegaDraw is not a licensed gambling product and does not move money.
            </p>
            <ButtonLink href="/about" variant="goldOutline" size="lg" className="mt-6">About MegaDraw</ButtonLink>
          </div>
          <HousePromises />
        </section>

        <section className="grid items-start gap-6 pt-16 lg:grid-cols-[20rem_minmax(0,1fr)] lg:gap-14 lg:pt-24">
          <div>
            <h2 className="type-page">Good questions</h2>
            <p className="mt-2 text-lg leading-relaxed text-mist">Short answers before you sit down.</p>
            <ButtonLink href="/faq" variant="outline" size="lg" className="mt-5">See all questions</ButtonLink>
          </div>
          <FaqList extra={entries.filter((entry) => entry.kind === "faq")} limit={5} />
        </section>

        <section className="relative isolate mt-16 overflow-hidden rounded-xl border border-gold/45 bg-black lg:mt-24">
          <Image src="/art/rooms/gold.webp" alt="" fill sizes="(min-width: 1640px) 1600px, 100vw" className="-z-10 object-cover object-[50%_62%] opacity-80" />
          <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,#050403_12%,rgb(5_4_3/72%)_50%,transparent)]" />
          <div className="max-w-xl px-6 py-14 sm:px-10 lg:py-20">
            <h2 className="type-marquee">Your seat is waiting</h2>
            <p className="mt-4 text-lg leading-relaxed text-paper/90">Make a free account, claim your demo credits and pick a table.</p>
            <ButtonLink href="/signup" variant="gold" size="2xl" className="btn-shine mt-7 max-sm:w-full">Sign Up</ButtonLink>
          </div>
        </section>
      </div>
    </main>
  );
}
