import { Table2 } from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { dashboardSidebarItems } from "@/features/dashboard/dashboard-sidebar";
import { HistoryFilters, HistoryPages, type HistoryQuery } from "@/features/dashboard/history-nav";
import { memberData, pageNumber } from "@/features/dashboard/member";
import { MemberTable } from "@/features/dashboard/member-lists";
import { formatDateTime } from "@/lib/format";
import { getMyParticipation } from "@/services/me";

export const metadata = { title: "My tables" };
const path = "/dashboard/my-tables";
const filters = {
  all: "All", active: "Active", completed: "Completed", cancelled: "Cancelled", withdrawn: "Withdrawn",
};

export default async function MyTablesPage({ searchParams }: { searchParams: HistoryQuery }) {
  const [query, items] = await Promise.all([searchParams, memberData(path, getMyParticipation())]);
  const filter = query.filter && Object.hasOwn(filters, query.filter) ? query.filter : "all";
  const filtered = items.filter(({ status, table }) => {
    if (filter === "all") return true;
    if (status === "withdrawn") return filter === "withdrawn";
    if (!table) return false;
    if (["completed", "cancelled"].includes(table.status)) return filter === table.status;
    return filter === "active";
  });
  const page = Math.min(pageNumber(query.page), Math.ceil(filtered.length / 12) || 1);
  return (
    <DashboardShell title="My tables" description="Review your entries and open a table for live details."
      badge="Participation" icon={Table2} items={dashboardSidebarItems}>
      <HistoryFilters filters={filters} active={filter} path={path} />
      {filtered.length === 0 ? (
        <EmptyState icon={Table2} title={items.length ? "No matching tables" : "No tables yet"}
          action={<ButtonLink href="/dashboard/tables" size="sm">Explore tables</ButtonLink>} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.slice((page - 1) * 12, page * 12).map(({ id, table, joinedAt, status }) =>
            table ? <MemberTable key={id} table={table} joinedAt={joinedAt} withdrawn={status === "withdrawn"} /> :
              <p key={id} className="rounded-xl border p-5 text-sm text-mist">Archived table · Joined {formatDateTime(joinedAt)}</p>,
          )}
        </div>
      )}
      <HistoryPages page={page} hasMore={filtered.length > page * 12} path={path} filter={filter} />
    </DashboardShell>
  );
}
