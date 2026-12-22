import { Sparkles, Table2 } from "lucide-react";
import Link from "next/link";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { StatusBadge } from "@/components/tables/status-badge";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ProgressBar } from "@/components/ui/progress-bar";
import { adminSidebarFor } from "@/features/admin/admin-sidebar";
import { requireAdminUser } from "@/features/admin/admin-gate";
import { formatDateTime, occupancy } from "@/lib/format";
import { listAdminTables } from "@/services/admin";
import { readFilters, TableFilters, TablePagination, type TableQuery } from "@/features/tables/table-filters";

export const metadata = { title: "Admin · Tables" };
export const dynamic = "force-dynamic";

export default async function AdminTablesPage({ searchParams }: { searchParams: Promise<TableQuery> }) {
  const user = await requireAdminUser("/admin/tables");
  const canWrite = ["admin", "super_admin"].includes(user.role);
  const filters = readFilters(await searchParams, true);
  const data = await listAdminTables(filters.options);

  return (
    <DashboardShell
      title="Tables"
      description={`${data.pagination.total} matching tables, including drafts and unlisted tables.`}
      badge="Admin"
      icon={Table2}
      items={adminSidebarFor(user.role)}
      variant="admin"
      action={canWrite &&
        <ButtonLink href="/admin/tables/create" variant="gold" size="sm">
          <Sparkles className="h-4 w-4" />
          Create table
        </ButtonLink>
      }
    >
      <TableFilters {...filters} />
      {data.items.length === 0 ? (
        <EmptyState
          icon={Table2}
          title="No tables found"
          description="Reset the filters to see the full catalog."
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-line bg-surface">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="bg-ink-2/80 text-[11px] uppercase tracking-[0.14em] text-mist">
              <tr>
                <th className="px-4 py-3 text-left">Table</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3 text-left">Occupancy</th>
                <th className="px-4 py-3 text-left">Winners</th>
                <th className="px-4 py-3 text-left">Draw</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {data.items.map((table) => {
                const filled = occupancy(table.currentParticipants, table.maxParticipants);
                return (
                  <tr key={table.id} className="text-paper">
                    <td className="px-4 py-3">
                      <Link href={`/admin/tables/${table.id}`} className="font-medium hover:text-accent">
                        {table.name}
                      </Link>
                      <p className="text-xs text-mist capitalize">{table.visibility} {table.featured && "· Featured"}</p>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={table.status} />
                    </td>
                    <td className="px-4 py-3 w-56">
                      <ProgressBar
                        value={table.currentParticipants}
                        max={table.maxParticipants}
                      />
                      <p className="mt-1.5 text-xs text-mist">
                        {table.currentParticipants}/{table.maxParticipants} ({filled}%)
                      </p>
                    </td>
                    <td className="px-4 py-3 text-paper">{table.winnerCount}</td>
                    <td className="px-4 py-3 text-mist">
                      {formatDateTime(table.drawScheduledAt)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/admin/tables/${table.id}`}
                        className="text-xs text-accent hover:underline"
                      >
                        {canWrite ? "Manage" : "Review"} →
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <TablePagination {...filters} pagination={data.pagination} />
    </DashboardShell>
  );
}
