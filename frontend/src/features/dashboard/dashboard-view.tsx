import { BellRing, Clover, LayoutGrid, Pencil, ShieldCheck } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { WalletBalanceCard } from "@/components/casino/finance-cards";
import { TransactionTable } from "@/components/casino/transaction-table";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { TableCard } from "@/components/tables/table-card";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Countdown } from "@/components/ui/countdown";
import { FriendlyDate } from "@/components/ui/friendly-date";
import { drawStatusLabels } from "@/components/lobby/draw-board";
import { ResendVerificationButton } from "@/features/auth/resend-verification-button";
import { formatDate, formatNumber } from "@/lib/format";
import { requestTime } from "@/lib/request-time";
import { roomArt, roomOf } from "@/lib/rooms";
import type { MemberActivity, MemberDashboard, MemberPreferences } from "@/services/me";
import type { LedgerTransaction, Wallets } from "@/types/finance";
import { dashboardSidebarItems } from "./dashboard-sidebar";
import { MemberAvatar } from "./member-avatar";
import { ActivityList, MemberTable, ResultsList } from "./member-lists";

function Section({ title, href, more = "See all", children, id }: { title: string; href: string; more?: string; children: ReactNode; id?: string }) {
  return (
    <section id={id} className="scroll-mt-24">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
        <h2 className="type-section">{title}</h2>
        <Link href={href} aria-label={`${more}: ${title}`} className="font-bold text-gold-bright hover:underline">{more}</Link>
      </div>
      {children}
    </section>
  );
}

export function DashboardView({ data, preferences, activity, wallets, transactions = [] }: {
  data: MemberDashboard;
  preferences: MemberPreferences;
  activity: MemberActivity[];
  wallets?: Wallets | null;
  transactions?: LedgerTransaction[];
}) {
  const { user, stats, upcomingDraws, notifications, unreadNotifications, joinedTables, recentResults } = data;
  const items = dashboardSidebarItems.map((item) =>
    item.href === "/dashboard/notifications" && unreadNotifications ? { ...item, badge: unreadNotifications } : item,
  );
  const now = requestTime();
  const next = upcomingDraws.find((draw) => draw.status === "scheduled" && Date.parse(draw.scheduledAt) > now) ?? upcomingDraws[0];
  const nextTable = next && joinedTables.find((table) => table.id === next.tableId);
  const room = nextTable ? roomOf(nextTable) : null;
  const scores = [
    { title: "Tables you're at", count: stats.tablesJoined, href: "/dashboard/my-tables" },
    { title: "Draws coming up", count: stats.upcomingDraws, href: "#upcoming" },
    { title: "Draws finished", count: stats.completedDraws, href: "/dashboard/results" },
    { title: "Wins", count: stats.wins, href: "/dashboard/results?filter=wins" },
  ];

  return (
    <DashboardShell title={`Welcome, ${user.fullName.trim().split(/\s+/)[0]}`} badge="Overview" icon={LayoutGrid} items={items}>
      <div className="space-y-4">
        {!user.emailVerified && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gold/50 bg-[#33260d] p-4 font-semibold text-gold-bright">
            Verify your email before joining a table.
            <ResendVerificationButton />
          </div>
        )}
        {preferences.pausedUntil && (
          <p className="rounded-xl border border-gold/50 bg-[#33260d] p-4 text-gold-bright">
            New entries are paused until {new Date(preferences.pausedUntil).toUTCString()}.{" "}
            <Link className="font-bold underline" href="/dashboard/settings#participation">View your break</Link>
          </p>
        )}

        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_23rem]">
          <div className="min-w-0 space-y-9">
            <section data-room={room ?? "emerald"} aria-label="Your next draw" className="room-frame lights-up rounded-xl border border-gold/40">
              <Image src={room ? roomArt[room] : "/art/rooms/lobby.webp"} alt="" fill sizes="(min-width: 1280px) 60vw, 100vw" loading="eager" className="slow-push object-cover object-[50%_60%]" />
              <div aria-hidden className="absolute inset-0 bg-[linear-gradient(90deg,var(--room-deep)_22%,color-mix(in_srgb,var(--room-deep)_60%,transparent)_52%,transparent)] max-sm:bg-[linear-gradient(0deg,var(--room-deep)_45%,transparent)]" />
              <div className="relative flex min-h-[21rem] max-w-md flex-col items-start justify-end p-5 pt-32 sm:justify-center sm:p-8">
                {next ? (
                  <>
                    <p className="font-semibold text-(--room)">Your next draw</p>
                    <p className="mt-1 type-page wrap-anywhere">{next.tableName}</p>
                    <p className="mt-2 text-lg text-paper/85"><FriendlyDate value={next.scheduledAt} /></p>
                    {next.status === "scheduled" && <Countdown target={next.scheduledAt} className="mt-5 w-full max-w-sm" />}
                    <ButtonLink href={`/draws/${next.id}`} variant="gold" size="lg" className="mt-5">Go to the draw</ButtonLink>
                  </>
                ) : (
                  <>
                    <p className="type-page">The tables are waiting</p>
                    <p className="mt-3 text-lg text-paper/85">Pick a table, take a seat, and your next draw shows up here.</p>
                    <ButtonLink href="/dashboard/tables" variant="gold" size="lg" className="mt-6">Find a table</ButtonLink>
                  </>
                )}
              </div>
            </section>

            {joinedTables.length > 0 && (
              <Section title="Your seats" href="/dashboard/my-tables">
                <div className="grid gap-4 2xl:grid-cols-2">
                  {joinedTables.map((table) => <MemberTable key={table.id} table={table} />)}
                </div>
              </Section>
            )}

            {!preferences.pausedUntil && data.availableTables.length > 0 && (
              <Section title="Open tables" href="/dashboard/tables">
                <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
                  {data.availableTables.map((table) => <TableCard key={table.id} table={table} />)}
                </div>
              </Section>
            )}

            {upcomingDraws.length > 0 && (
              <Section id="upcoming" title="Your upcoming draws" href="/draws" more="Draw room">
                <ul className="divide-y overflow-hidden rounded-xl border border-gold/35 bg-[#070b09]">
                  {upcomingDraws.map((draw) => (
                    <li key={draw.id}>
                      <Link href={`/draws/${draw.id}`} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 hover:bg-gold/8 sm:px-5">
                        <span className="min-w-0">
                          <span className="block font-marquee text-xl wrap-anywhere">{draw.tableName}</span>
                          <span className="text-mist"><FriendlyDate value={draw.scheduledAt} /></span>
                        </span>
                        {draw.status === "scheduled" ? <Countdown compact target={draw.scheduledAt} className="flap px-3 py-1.5 text-lg" />
                          : <Badge tone={drawStatusLabels[draw.status].tone}>{drawStatusLabels[draw.status].label}</Badge>}
                      </Link>
                    </li>
                  ))}
                </ul>
              </Section>
            )}

            <Section title="Recent results" href="/dashboard/results"><ResultsList items={recentResults} compact /></Section>
            {wallets && <Section title="Recent credit history" href="/dashboard/transactions">
              <TransactionTable items={transactions} empty="Nothing here yet. Claim demo credits from your wallet to get started." />
            </Section>}
          </div>

          <aside className="min-w-0 space-y-4 md:max-xl:grid md:max-xl:grid-cols-2 md:max-xl:items-start md:max-xl:gap-4 md:max-xl:space-y-0">
            <section className="room-felt relative overflow-hidden rounded-xl border border-gold/60 p-5">
              <div aria-hidden className="sunburst absolute inset-0" />
              <div className="relative">
                <div className="flex items-center gap-4">
                  <MemberAvatar user={user} photo={preferences.photo} />
                  <div className="min-w-0 wrap-anywhere">
                    <h2 className="type-table-title">{user.fullName}</h2>
                    <p className="text-paper/75">{user.username ? `@${user.username}` : `Player since ${formatDate(user.createdAt)}`}</p>
                  </div>
                </div>
                {!preferences.hideContactDetails && <p className="mt-4 text-paper/80 wrap-anywhere">{user.email}<br />{user.mobileNumber}</p>}
                <div className="mt-4 flex flex-wrap gap-2">
                  <Badge tone={user.emailVerified ? "emerald" : "gold"}>Email {user.emailVerified ? "verified" : "not verified"}</Badge>
                  <Badge tone={preferences.mobileVerified ? "emerald" : "slate"}>Mobile {preferences.mobileVerified ? "verified" : "not verified"}</Badge>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <ButtonLink href="/dashboard/profile" variant="goldOutline"><Pencil className="size-4" aria-hidden /> Edit profile</ButtonLink>
                  {user.role !== "user" && <ButtonLink href="/admin" variant="violet"><ShieldCheck className="size-4" aria-hidden /> Admin</ButtonLink>}
                </div>
              </div>
            </section>

            {wallets && (
              <WalletBalanceCard account={wallets.internal}
                footer={<div className="flex flex-wrap gap-2">
                  <ButtonLink href="/dashboard/wallet" variant="gold">Open wallet</ButtonLink>
                  <ButtonLink href="/dashboard/bids" variant="outline">My bids</ButtonLink>
                </div>} />
            )}

            <section aria-label="Your record" className="casino-panel grid grid-cols-2 overflow-hidden rounded-xl">
              {scores.map(({ title, count, href }) => (
                <Link key={title} href={href} className="border-r border-b p-4 transition nth-[2n]:border-r-0 nth-[n+3]:border-b-0 hover:bg-gold/8">
                  <strong className="type-stat block text-gold-bright">{formatNumber(count)}</strong>
                  <span className="mt-1.5 block text-[0.9375rem] text-mist">{title}</span>
                </Link>
              ))}
            </section>

            <section className="casino-panel rounded-xl p-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="type-section">Messages</h2>
                <Link href="/dashboard/notifications" className="font-bold text-gold-bright hover:underline">Open inbox</Link>
              </div>
              {!notifications.length && <p className="mt-3 flex items-center gap-2 text-mist"><BellRing className="size-4.5" aria-hidden /> No messages yet.</p>}
              <ul className="mt-2 divide-y">
                {notifications.slice(0, 4).map((item) => (
                  <li key={item.id} className="py-3 wrap-anywhere">
                    <p className="font-semibold">
                      {!item.readAt && <span className="mr-2 inline-block size-2 rounded-full bg-gold-bright align-middle"><span className="sr-only">Unread: </span></span>}
                      {item.title}
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-[0.9375rem] text-mist">{item.body}</p>
                  </li>
                ))}
              </ul>
            </section>

            <section className="casino-panel rounded-xl p-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="type-section">Account activity</h2>
                <Link href="/dashboard/activity" className="font-bold text-gold-bright hover:underline">See all</Link>
              </div>
              <ActivityList items={activity.slice(0, 4)} />
            </section>
            <Link href="/how-it-works" className="flex min-h-14 items-center gap-3 rounded-xl border px-5 font-semibold hover:border-gold/60">
              <Clover className="size-5 text-gold" aria-hidden /> New to MegaDraw? How to play
            </Link>
          </aside>
        </div>
      </div>
    </DashboardShell>
  );
}
