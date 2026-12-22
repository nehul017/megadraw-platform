import { CalendarClock, Clover, Trophy } from "lucide-react";
import Link from "next/link";
import { TablePoster } from "@/components/casino/table-poster";
import { DrawBoard } from "@/components/lobby/draw-board";
import { FloorFeed } from "@/components/lobby/floor-feed";
import { FloorStage } from "@/components/lobby/floor-stage";
import { Notices } from "@/components/lobby/notices";
import { SeatStrip } from "@/components/lobby/seat-strip";
import { WinnersWall } from "@/components/lobby/winners-wall";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { SectionHeader } from "@/components/ui/section-header";
import { isJoinable } from "@/lib/rooms";
import { requestTime } from "@/lib/request-time";
import { getCurrentUser } from "@/services/auth";
import { getContent } from "@/services/content";
import { getMemberDashboard } from "@/services/me";
import { getStats, getTables, getUpcomingDraws, getWinners } from "@/services/tables";

const more = "font-bold text-gold-bright underline-offset-4 hover:underline";

export default async function LobbyPage() {
  const [content, user, catalog, draws, winners, stats] = await Promise.all([
    getContent(),
    getCurrentUser(),
    getTables({ pageSize: 24, sort: "soonest" }).catch(() => null),
    getUpcomingDraws(6).catch(() => null),
    getWinners(8).catch(() => null),
    getStats().catch(() => null),
  ]);
  const seats = user ? (await getMemberDashboard().catch(() => null))?.joinedTables ?? [] : [];
  const now = requestTime();
  const entries = content?.entries ?? [];
  const tables = catalog?.items ?? [];
  // Tables you can sit at come first, then the ones worth watching.
  const floor = [...tables].sort((a, b) =>
    Number(isJoinable(b)) - Number(isJoinable(a)) || Number(b.featured ?? false) - Number(a.featured ?? false));
  const stage = floor.slice(0, 6);

  return (
    <main className="wrap pt-5">
      <h1 className="sr-only">{user ? `Casino lobby, welcome back ${user.fullName}` : "Casino lobby"}</h1>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_21.5rem]">
        {stage.length ? <FloorStage tables={stage} /> : (
          <EmptyState icon={Clover} className="grid min-h-[30rem] place-items-center"
            title={catalog ? "The tables are being set" : "Tables are taking a break"}
            description={catalog ? "No tables are open right now. New ones appear here as soon as they are published." : "Please try again in a moment."}
            action={<ButtonLink href="/draws" variant="gold">See the draw schedule</ButtonLink>} />
        )}
        <FloorFeed tables={tables} draws={draws ?? []} winners={winners ?? []} stats={stats} now={now} />
      </div>

      <Notices
        banner={entries.find((entry) => entry.kind === "banner")}
        announcement={content?.announcement}
        news={entries.filter((entry) => entry.kind === "announcement").slice(0, 3)}
      />

      {seats.length > 0 && (
        <section className="mt-10">
          <SectionHeader title="Your seats" action={<Link href="/dashboard/my-tables" className={more}>All my tables</Link>} />
          <SeatStrip tables={seats.slice(0, 3)} now={now} />
        </section>
      )}

      {floor.length > 0 && (
        <section className="mt-10">
          <SectionHeader title="Walk the floor" description="Every table shows its fee, seats and draw time before you sit down."
            action={<Link href="/tables" className={more}>All tables</Link>} />
          <div className="snap-carousel -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pt-2 pb-4 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {floor.slice(0, 8).map((table) => <TablePoster key={table.id} table={table} className="w-[82vw] shrink-0 snap-center sm:w-auto" />)}
          </div>
        </section>
      )}

      <section className="mt-10">
        <SectionHeader title="Draw board" description="Every draw runs at its published time." action={<Link href="/draws" className={more}>Open the draw room</Link>} />
        {draws?.length ? <DrawBoard draws={draws} now={now} /> : (
          <EmptyState icon={CalendarClock} title={draws ? "No draws on the board" : "The board is offline"} description={draws ? "New tables post their draw time automatically." : "Please try again in a moment."} />
        )}
      </section>

      <section className="mt-10">
        <SectionHeader title="Winners wall" description="Posted after each draw. Names stay private." action={<Link href="/winners" className={more}>All winners</Link>} />
        {winners?.length ? <WinnersWall winners={winners} /> : (
          <EmptyState icon={Trophy} title="The wall is waiting" description="Winners go up here after the first published draw." />
        )}
      </section>
    </main>
  );
}
