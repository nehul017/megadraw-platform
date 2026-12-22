import type { LucideIcon } from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { TableRoster } from "@/components/desk/table-roster";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { adminSidebarFor } from "@/features/admin/admin-sidebar";
import { requireAdminUser } from "@/features/admin/admin-gate";
import { listAdminTables } from "@/services/admin";

export async function AdminTableHub({ path, title, description, icon, target, linkLabel }: {
  path: string;
  title: string;
  description: string;
  icon: LucideIcon;
  target: "participants" | "bids";
  linkLabel: string;
}) {
  const user = await requireAdminUser(path);
  const data = await listAdminTables({ pageSize: 48, sort: "soonest" });
  return (
    <DashboardShell title={title} description={description} badge="Admin" icon={icon} items={adminSidebarFor(user.role)} variant="admin">
      {data.items.length === 0 ? (
        <EmptyState icon={icon} title="No tables yet" description="Create a table to start taking seats." />
      ) : (
        <TableRoster tables={data.items} action={(table) => (
          <ButtonLink href={`/admin/tables/${table.id}/${target}`} variant="secondary" size="sm">
            {linkLabel}{target === "bids" && !table.economy?.bidding.enabled && " (off)"}
          </ButtonLink>
        )} />
      )}
    </DashboardShell>
  );
}
