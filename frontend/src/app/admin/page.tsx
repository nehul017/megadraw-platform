import {
  Activity,
  CalendarDays,
  LayoutDashboard,
  ScrollText,
  Sparkles,
  Table2,
  Trophy,
  UserPlus,
  Users,
} from "lucide-react";
import Link from "next/link";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { StatCard } from "@/components/ui/stat-card";
import { adminSidebarFor } from "@/features/admin/admin-sidebar";
import { requireAdminUser } from "@/features/admin/admin-gate";
import { ActivityChart } from "@/features/admin/activity-chart";
import { SystemHealth, UpcomingDraws } from "@/features/admin/overview-activity";
import { formatDateTime, initials } from "@/lib/format";
import { getAdminDashboard } from "@/services/admin";

export const metadata = { title: "Admin dashboard" };
export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const staff = await requireAdminUser();
  const manager = staff.role === "admin" || staff.role === "super_admin";
  const operations = manager || staff.role === "moderator";
  const data = await getAdminDashboard();

  return (
    <DashboardShell
      title="Operations overview"
      description="Account activity, table occupancy and draw operations across MegaDraw."
      badge={staff.role === "support" ? "Support agent" : staff.role.replace("_", " ")}
      icon={LayoutDashboard}
      items={adminSidebarFor(staff.role)}
      variant="admin"
      action={
        manager ? (
          <ButtonLink href="/admin/tables/create" variant="violet" size="sm">
            <Sparkles className="h-4 w-4" />
            Create table
          </ButtonLink>
        ) : staff.role === "support" ? (
          <ButtonLink href="/admin/support" variant="violet" size="sm">
            Open support queue
          </ButtonLink>
        ) : null
      }
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Registered users"
          value={data.counts.usersTotal.toLocaleString()}
          hint={`${data.counts.usersActive} active · ${data.counts.usersNewLast7Days} new in 7 days`}
          icon={Users}
          tone="violet"
        />
        <StatCard
          label="Total tables"
          value={data.counts.tablesTotal.toLocaleString()}
          hint={`${data.counts.tablesOpen} open · ${data.counts.tablesCompleted} completed`}
          icon={Table2}
          tone="emerald"
        />
        <StatCard
          label="Completed draws"
          value={data.counts.drawsCompleted.toLocaleString()}
          hint={`${data.counts.drawsPublished} published`}
          icon={Trophy}
          tone="gold"
        />
        <StatCard
          label="Upcoming draws"
          value={data.counts.drawsScheduled.toLocaleString()}
          hint={`${data.counts.drawsProcessing} in progress`}
          icon={CalendarDays}
          tone="slate"
        />
      </div>

      <div className="mt-5 grid items-start gap-5 xl:grid-cols-[minmax(0,1.85fr)_minmax(18rem,1fr)]">
        <div className="grid min-w-0 content-start gap-5">
          <ActivityChart days={data.dailyActivity} />
          {operations && (
            <div className={`grid gap-5 ${manager ? "xl:grid-cols-2" : ""}`}>
              <section className="card-elevated rounded-2xl p-4 sm:p-5">
                <div className="flex items-center gap-2">
                  <Activity className="size-4 text-accent" />
                  <h2 className="font-display text-base text-paper">Recent tables</h2>
                  <Link
                    href="/admin/tables"
                    className="ml-auto text-xs text-accent hover:underline"
                  >
                    Manage all →
                  </Link>
                </div>
                <ul className="mt-3 divide-y divide-white/8">
                  {data.recentTables.length === 0 ? (
                    <li className="py-5 text-sm text-mist">No tables yet.</li>
                  ) : (
                    data.recentTables.map((table) => (
                      <li
                        key={table.id}
                        className="flex flex-wrap items-center justify-between gap-3 py-2.5 [overflow-wrap:anywhere]"
                      >
                        <div className="min-w-0">
                          <Link
                            href={`/admin/tables/${table.id}`}
                            className="text-sm text-paper hover:text-accent"
                          >
                            {table.name}
                          </Link>
                          <p className="text-xs text-mist">
                            {table.currentParticipants}/{table.maxParticipants} seated ·{" "}
                            {table.winnerCount} winners
                          </p>
                        </div>
                        <Badge
                          tone={
                            table.status === "open" || table.status === "almost_full"
                              ? "emerald"
                              : table.status === "completed"
                                ? "slate"
                                : table.status === "drawing"
                                  ? "violet"
                                  : "gold"
                          }
                        >
                          {table.status.replace("_", " ")}
                        </Badge>
                      </li>
                    ))
                  )}
                </ul>
              </section>

              {manager && (
                <section className="card-elevated rounded-2xl p-4 sm:p-5">
                  <div className="flex items-center gap-2">
                    <UserPlus className="size-4 text-accent-2" />
                    <h2 className="font-display text-base text-paper">
                      Recent registrations
                    </h2>
                  </div>
                  <ul className="mt-3 divide-y divide-white/8">
                    {data.recentRegistrations.length === 0 ? (
                      <li className="py-5 text-sm text-mist">No registrations.</li>
                    ) : (
                      data.recentRegistrations.map((user) => (
                        <li
                          key={user.id}
                          className="flex flex-wrap items-center justify-between gap-3 py-2.5 [overflow-wrap:anywhere]"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent-2/15 text-xs text-accent-2">
                              {initials(user.fullName)}
                            </div>
                            <div className="min-w-0">
                              <Link
                                href={`/admin/users/${user.id}`}
                                className="text-sm text-paper hover:text-accent"
                              >
                                {user.fullName}
                              </Link>
                              <p className="truncate text-xs text-mist">{user.email}</p>
                            </div>
                          </div>
                          <Badge tone="slate" className="capitalize">
                            {user.role.replace("_", " ")}
                          </Badge>
                        </li>
                      ))
                    )}
                  </ul>
                </section>
              )}
            </div>
          )}
        </div>

        <div className="grid min-w-0 content-start gap-5">
          <SystemHealth health={data.health} />
          {operations && <UpcomingDraws draws={data.upcomingDraws} />}
          {manager && (
            <section className="card-elevated rounded-2xl p-4 sm:p-5">
              <div className="flex items-center gap-2">
                <ScrollText className="size-4 text-gold" />
                <h2 className="font-display text-base text-paper">
                  Recent administrative activity
                </h2>
                <Link
                  href="/admin/audit-logs"
                  className="ml-auto shrink-0 text-xs text-accent hover:underline"
                >
                  View full log →
                </Link>
              </div>
              {data.recentAudits.length === 0 ? (
                <p className="mt-3 text-sm text-mist">No audit entries yet.</p>
              ) : (
                <ul className="mt-2 divide-y divide-white/8">
                  {data.recentAudits.map((entry) => (
                    <li key={entry.id} className="py-2.5">
                      <div className="flex items-start justify-between gap-3">
                        <Link
                          href={`/admin/audit-logs?action=${encodeURIComponent(entry.action)}`}
                          className="font-mono text-xs text-accent hover:underline"
                        >
                          {entry.action}
                        </Link>
                        <time
                          dateTime={entry.createdAt}
                          className="shrink-0 text-[11px] text-mist"
                        >
                          {formatDateTime(entry.createdAt)}
                        </time>
                      </div>
                      <p className="mt-1 text-xs text-mist [overflow-wrap:anywhere]">
                        {entry.entityType}
                        {entry.entityId ? ` · ${entry.entityId.slice(0, 8)}…` : ""}
                        {" · "}
                        {entry.ip || "No IP"}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </div>
      </div>
    </DashboardShell>
  );
}
