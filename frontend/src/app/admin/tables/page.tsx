import { Table2 } from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { TableRoster } from "@/components/desk/table-roster";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { adminSidebarFor } from "@/features/admin/admin-sidebar";
import { requireAdminUser } from "@/features/admin/admin-gate";
import { listAdminTables } from "@/services/admin";
import { readFilters, TableFilters, TablePagination, type TableQuery } from "@/features/tables/table-filters";

export const metadata = { title: "Tables" };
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
        <ButtonLink href="/admin/tables/create" variant="gold">
          Create table
        </ButtonLink>
      }
    >
      <TableFilters {...filters} />
      {data.items.length === 0 ? (
        <EmptyState
          icon={Table2}
          title="No tables found"
          description="Reset the filters to see the full list."
        />
      ) : (
        <TableRoster tables={data.items} action={(table) => (
          <ButtonLink href={`/admin/tables/${table.id}`} variant="secondary" size="sm">{canWrite ? "Manage" : "Review"}</ButtonLink>
        )} />
      )}
      <TablePagination {...filters} pagination={data.pagination} />
    </DashboardShell>
  );
}
