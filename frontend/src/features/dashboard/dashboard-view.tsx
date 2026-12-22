import {
  Activity, ArrowRight, BellRing, CheckCircle2, Clock3, LayoutGrid, Pencil,
  ReceiptText, ShieldCheck, Table2, Trophy, type LucideIcon,
} from "lucide-react";
import { WalletBalanceCard } from "@/components/casino/finance-cards";
import { credits, ledgerTypeLabels, type LedgerTransaction, type Wallets } from "@/types/finance";
import Link from "next/link";
import type { ReactNode } from "react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { TableCard } from "@/components/tables/table-card";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Countdown } from "@/components/ui/countdown";
import { ResendVerificationButton } from "@/features/auth/resend-verification-button";
import { formatDate, formatDateTime, formatNumber } from "@/lib/format";
import type { MemberActivity, MemberDashboard, MemberPreferences } from "@/services/me";
import { dashboardSidebarItems } from "./dashboard-sidebar";
import { MemberAvatar } from "./member-avatar";
import { ActivityList, MemberTable, ResultsList } from "./member-lists";

function Section({ title, href, icon: Icon, children }: {
  title: string; href: string; icon: LucideIcon; children: ReactNode;
}) {
  return (
    <section className="rounded-xl border border-line bg-surface px-4 pt-5 pb-2 sm:px-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-4">
        <h2 className="flex items-center gap-2 font-semibold tracking-tight"><Icon size={17} className="text-mist" />{title}</h2>
        <Link className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
          aria-label={`View all ${title.toLowerCase()}`} href={href}>
          View all <ArrowRight size={14} />
        </Link>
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
    item.href === "/dashboard/notifications" && unreadNotifications
      ? { ...item, badge: unreadNotifications }
      : item,
  );
  const cards = [
    { title: "Active tables", count: stats.tablesJoined, icon: Table2, color: "text-accent", href: "/dashboard/my-tables" },
    { title: "Upcoming draws", count: stats.upcomingDraws, icon: Clock3, color: "text-cyan", href: "#upcoming" },
    { title: "Completed draws", count: stats.completedDraws, icon: CheckCircle2, color: "text-violet-300", href: "/dashboard/results" },
    { title: "Total wins", count: stats.wins, icon: Trophy, color: "text-gold", href: "/dashboard/results?filter=wins" },
  ];

  return (
    <DashboardShell title={`Welcome, ${user.fullName.trim().split(/\s+/)[0]}`} badge="Overview" icon={LayoutGrid} items={items}>
      <div className="space-y-5">
        <section className="relative isolate flex flex-wrap items-center gap-4 overflow-hidden rounded-xl border border-accent/20 bg-linear-to-r from-surface via-surface to-accent/10 p-5 sm:p-6">
          <div aria-hidden className="noise-grid absolute inset-y-0 right-0 -z-10 w-1/3" />
          <MemberAvatar user={user} photo={preferences.photo} />
          <div className="min-w-0 flex-1 basis-44 [overflow-wrap:anywhere]">
            <h2 className="font-display text-xl font-semibold">{user.fullName}</h2>
            <p className="mt-0.5 text-sm text-mist">{user.username && `@${user.username} · `}Member since {formatDate(user.createdAt)}</p>
            {!preferences.hideContactDetails && <p className="mt-1 text-sm text-mist">{user.email} · {user.mobileNumber}</p>}
            <div className="mt-3 flex flex-wrap gap-2">
              <Badge tone={user.emailVerified ? "emerald" : "gold"}>Email {user.emailVerified ? "verified" : "unverified"}</Badge>
              <Badge tone={preferences.mobileVerified ? "emerald" : "slate"}>Mobile {preferences.mobileVerified ? "verified" : "unverified"}</Badge>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {user.role !== "user" && <ButtonLink href="/admin" variant="violet" size="sm"><ShieldCheck size={15} /> Admin</ButtonLink>}
            <ButtonLink href="/dashboard/profile" variant="secondary" size="sm"><Pencil size={14} /> Edit profile</ButtonLink>
          </div>
        </section>
        {!user.emailVerified && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gold/30 bg-gold/5 p-4 text-sm text-gold">
            Verify your email before joining a table.
            <ResendVerificationButton />
          </div>
        )}
        {preferences.pausedUntil && (
          <p className="rounded-xl border border-gold/30 bg-gold/5 p-4 text-sm text-gold">
            New entries are paused until {new Date(preferences.pausedUntil).toUTCString()}.{" "}
            <Link className="underline" href="/dashboard/settings#participation">View self-exclusion</Link>
          </p>
        )}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {cards.map(({ title, count, icon: Icon, color, href }) => (
            <Link key={title} href={href} className="rounded-xl border border-line bg-surface p-4 transition hover:border-mist/50">
              <div className={`flex items-center justify-between gap-1 ${color}`}>
                <strong className="font-display text-3xl font-semibold text-paper">{formatNumber(count)}</strong>
                <Icon className="size-5 shrink-0" />
              </div>
              <p className="mt-2 text-xs text-mist sm:text-sm">{title}</p>
            </Link>
          ))}
        </div>
        {wallets && (
          <section aria-labelledby="wallets-heading" className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
            <h2 id="wallets-heading" className="sr-only">Wallets</h2>
            <WalletBalanceCard account={wallets.internal}
              footer={<div className="flex flex-wrap gap-2">
                <ButtonLink href="/dashboard/wallet" size="sm" variant="secondary">Wallets</ButtonLink>
                <ButtonLink href="/dashboard/bids" size="sm" variant="outline">My bids</ButtonLink>
              </div>} />
            <Section title="Recent transactions" icon={ReceiptText} href="/dashboard/transactions">
              {!transactions.length ? <p className="py-5 text-sm text-mist">No ledger activity yet. Claim demo credits from your wallet to get started.</p> : (
                <ul className="divide-y">
                  {transactions.map((tx) => {
                    const available = Number(tx.availableChange ?? 0);
                    const change = available || Number(tx.reservedChange ?? 0);
                    return (
                      <li key={tx.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                        <span className="min-w-0">
                          <span className="block font-medium">{ledgerTypeLabels[tx.type] ?? tx.type}</span>
                          <span className="block text-xs text-mist">{formatDateTime(tx.createdAt)}</span>
                        </span>
                        <span className={change >= 0 ? "type-money text-accent" : "type-money text-[#fca5a5]"}>
                          {change >= 0 ? "+" : "−"}{credits(Math.abs(change))}{available ? "" : " reserved"}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Section>
          </section>
        )}
        <section>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 pt-2">
            <h2 className="font-display text-xl font-semibold">Joined tables</h2>
            <Link className="text-sm font-medium text-accent hover:underline" href="/dashboard/my-tables">My tables →</Link>
          </div>
          {joinedTables.length ? (
            <div className="grid gap-4 md:grid-cols-2">
              {joinedTables.map((table) => <MemberTable key={table.id} table={table} />)}
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-4 rounded-xl border border-dashed border-line bg-ink-2 p-5">
              <Table2 className="size-6 text-mist" />
              <p className="min-w-0 flex-1 basis-56 text-sm text-mist">No active tables. Your entries will appear here.</p>
              <ButtonLink href="/dashboard/tables" variant="secondary" size="sm">Explore tables <ArrowRight size={15} /></ButtonLink>
            </div>
          )}
        </section>
        <div id="upcoming" className="grid scroll-mt-6 gap-4 md:grid-cols-2">
          <Section title="Upcoming draws" icon={Clock3} href="/dashboard/my-tables">
            {!upcomingDraws.length && <p className="py-5 text-sm text-mist">No draws scheduled for your tables.</p>}
            <ul className="divide-y">
              {upcomingDraws.map((draw) => (
                <li key={draw.id}>
                  <Link href={`/draws/${draw.id}`} className="flex flex-wrap items-center justify-between gap-2 py-4 text-sm hover:text-accent">
                    <div className="min-w-0 [overflow-wrap:anywhere]">
                      <p className="font-semibold">{draw.tableName}</p>
                      <p className="mt-1 text-xs text-mist">{formatDateTime(draw.scheduledAt)}</p>
                    </div>
                    {draw.status === "scheduled" ? <Countdown compact target={draw.scheduledAt} /> : <Badge tone="violet">{draw.status}</Badge>}
                  </Link>
                </li>
              ))}
            </ul>
          </Section>
          <Section title="Recent results" icon={Trophy} href="/dashboard/results">
            <ResultsList items={recentResults} compact />
          </Section>
          <Section title="Recent activity" icon={Activity} href="/dashboard/activity">
            <ActivityList items={activity.slice(0, 4)} />
          </Section>
          <Section title="Notifications" icon={BellRing} href="/dashboard/notifications">
            {!notifications.length && <p className="py-5 text-sm text-mist">No notifications yet.</p>}
            <ul className="divide-y">
              {notifications.slice(0, 4).map((item) => (
                <li key={item.id} className="py-4 text-sm [overflow-wrap:anywhere]">
                  <p className="font-medium">
                    {!item.readAt && <span className="mr-2 inline-block size-2 rounded-full bg-accent"><span className="sr-only">Unread: </span></span>}
                    {item.title}
                  </p>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-mist">{item.body}</p>
                </li>
              ))}
            </ul>
          </Section>
        </div>
        {!preferences.pausedUntil && data.availableTables.length > 0 && (
          <section>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 pt-2">
              <h2 className="font-display text-xl font-semibold">Open tables</h2>
              <Link className="text-sm font-medium text-accent hover:underline" href="/dashboard/tables">Explore tables →</Link>
            </div>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {data.availableTables.map((table) => <TableCard key={table.id} table={table} />)}
            </div>
          </section>
        )}
      </div>
    </DashboardShell>
  );
}
