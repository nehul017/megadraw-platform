import { Sparkles } from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { TableCard } from "@/components/tables/table-card";
import { EmptyState } from "@/components/ui/empty-state";
import { dashboardSidebarItems } from "@/features/dashboard/dashboard-sidebar";
import { HistoryFilters, HistoryPages, type HistoryQuery } from "@/features/dashboard/history-nav";
import { memberData, memberPreferences, pageNumber } from "@/features/dashboard/member";
import { getTables } from "@/services/tables";

export const metadata = { title: "Explore tables" };
export const dynamic = "force-dynamic";

const path = "/dashboard/tables";
const filters = { available: "Available", upcoming: "Upcoming", all: "All tables" };

export default async function DashboardTablesPage({ searchParams }: { searchParams: HistoryQuery }) {
  const [query, preferences] = await Promise.all([searchParams, memberData(path, memberPreferences())]);
  const filter = query.filter && Object.hasOwn(filters, query.filter) ? query.filter : "available";
  const page = pageNumber(query.page);
  const data = await getTables({
    page, pageSize: 12,
    available: filter === "available" || undefined,
    status: filter === "upcoming" ? "upcoming" : undefined,
  });
  const tables = data.items.filter((table) => !table.isSample);

  return (
    <DashboardShell
      title="Explore tables"
      description="Compare capacity and draw times. Open a table to see its live participant list."
      badge="Discover"
      icon={Sparkles}
      items={dashboardSidebarItems}
    >
      {preferences.pausedUntil && <p className="mb-5 rounded-xl border border-gold/25 bg-gold/5 p-4 text-sm text-gold">
        New entries are paused until {new Date(preferences.pausedUntil).toUTCString()}.
      </p>}
      <HistoryFilters filters={filters} active={filter} path={path} />
      {tables.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="No matching tables"
          description="Try a different filter or check back later."
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {tables.map((table) => (
            <TableCard key={table.id} table={table} />
          ))}
        </div>
      )}
      <HistoryPages path={path} page={page} filter={filter} hasMore={page < data.pagination.pages} />
    </DashboardShell>
  );
}
