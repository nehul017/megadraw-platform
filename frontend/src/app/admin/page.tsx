import { LayoutDashboard } from "lucide-react";
import Link from "next/link";
import { DeskPanel, FigureBoard } from "@/components/desk/board";
import { TableRoster } from "@/components/desk/table-roster";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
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
  const { counts } = data;

  return (
    <DashboardShell
      title="Overview"
      description="What is running on the floor, what needs you, and what happens next."
      badge={staff.role === "support" ? "Support agent" : staff.role.replace("_", " ")}
      icon={LayoutDashboard}
      items={adminSidebarFor(staff.role)}
      variant="admin"
      action={
        manager ? <ButtonLink href="/admin/tables/create" variant="gold">Create table</ButtonLink>
          : staff.role === "support" ? <ButtonLink href="/admin/support" variant="gold">Open support queue</ButtonLink> : null
      }
    >
      {operations && counts.drawsProcessing > 0 && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gold/50 bg-[#33260d] p-4 text-gold-bright">
          <p className="font-bold">{counts.drawsProcessing === 1 ? "1 draw is waiting to be checked and published." : `${counts.drawsProcessing} draws are waiting to be checked and published.`}</p>
          <ButtonLink href="/admin/draws?status=processing" variant="gold" size="sm">Review now</ButtonLink>
        </div>
      )}
      <FigureBoard items={[
        { label: "Open tables", value: counts.tablesOpen.toLocaleString(), hint: `${counts.tablesTotal.toLocaleString()} in total, ${counts.tablesCompleted.toLocaleString()} completed`, href: operations ? "/admin/tables" : undefined },
        { label: "Upcoming draws", value: counts.drawsScheduled.toLocaleString(), hint: `${counts.drawsProcessing.toLocaleString()} in progress`, href: operations ? "/admin/draws?status=scheduled" : undefined },
        { label: "Completed draws", value: counts.drawsCompleted.toLocaleString(), hint: `${counts.drawsPublished.toLocaleString()} published`, href: operations ? "/admin/results" : undefined },
        { label: "Registered users", value: counts.usersTotal.toLocaleString(), hint: `${counts.usersActive.toLocaleString()} active, ${counts.usersNewLast7Days.toLocaleString()} new in 7 days`, href: manager ? "/admin/users" : undefined },
      ]} />

      <div className="mt-4 grid items-start gap-4 xl:grid-cols-[minmax(0,1.85fr)_minmax(19rem,1fr)]">
        <div className="grid min-w-0 content-start gap-4">
          {operations && (
            <section>
              <div className="mb-3 flex items-center justify-between gap-3">
                <h2 className="text-lg font-bold">Newest tables</h2>
                <Link href="/admin/tables" className="text-[0.9375rem] font-bold text-accent hover:underline">All tables</Link>
              </div>
              {data.recentTables.length ? <TableRoster tables={data.recentTables} compact /> : <p className="casino-panel rounded-xl p-6 text-mist">No tables yet.</p>}
            </section>
          )}
          <ActivityChart days={data.dailyActivity} />
        </div>

        <div className="grid min-w-0 content-start gap-4">
          {operations && <UpcomingDraws draws={data.upcomingDraws} />}
          {manager && (
            <DeskPanel title="New members" href="/admin/users" linkLabel="All users">
              {data.recentRegistrations.length === 0 ? <p className="text-mist">No registrations.</p> : (
                <ul className="divide-y">
                  {data.recentRegistrations.map((user) => (
                    <li key={user.id} className="flex items-center gap-3 py-2.5">
                      <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full border border-gold/40 bg-felt text-sm font-bold">{initials(user.fullName)}</span>
                      <div className="min-w-0 flex-1">
                        <Link href={`/admin/users/${user.id}`} className="font-semibold wrap-anywhere hover:text-gold-bright">{user.fullName}</Link>
                        <p className="truncate text-sm text-mist">{user.email}</p>
                      </div>
                      {user.role !== "user" && <Badge tone="violet">{user.role.replace("_", " ")}</Badge>}
                    </li>
                  ))}
                </ul>
              )}
            </DeskPanel>
          )}
          {manager && (
            <DeskPanel title="Latest events" href="/admin/audit-logs" linkLabel="Full log">
              {data.recentAudits.length === 0 ? <p className="text-mist">No audit entries yet.</p> : (
                <ul className="divide-y">
                  {data.recentAudits.map((entry) => (
                    <li key={entry.id} className="py-2.5 wrap-anywhere">
                      <Link href={`/admin/audit-logs?action=${encodeURIComponent(entry.action)}`} className="font-semibold hover:text-gold-bright">{entry.action}</Link>
                      <p className="text-sm text-mist">
                        <time dateTime={entry.createdAt}>{formatDateTime(entry.createdAt)}</time>, {entry.entityType} {entry.entityId && `${entry.entityId.slice(0, 8)}…`}, {entry.ip || "no IP"}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </DeskPanel>
          )}
          <SystemHealth health={data.health} />
        </div>
      </div>
    </DashboardShell>
  );
}
