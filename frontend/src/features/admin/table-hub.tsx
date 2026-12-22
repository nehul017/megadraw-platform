import { ArrowRight, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { StatusBadge } from "@/components/tables/status-badge";
import { EmptyState } from "@/components/ui/empty-state";
import { adminSidebarFor } from "@/features/admin/admin-sidebar";
import { requireAdminUser } from "@/features/admin/admin-gate";
import { formatDateTime } from "@/lib/format";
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
        <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
          {data.items.map((table) => (
            <li key={table.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <p className="font-medium">{table.name}</p>
                <p className="mt-1 text-xs text-mist">
                  {table.currentParticipants}/{table.maxParticipants} seated · draw {formatDateTime(table.drawScheduledAt)}
                  {target === "bids" && !table.economy?.bidding.enabled && " · bidding off"}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <StatusBadge status={table.status} />
                <Link href={`/admin/tables/${table.id}/${target}`} className="inline-flex items-center gap-1 text-sm font-medium text-accent hover:underline">
                  {linkLabel} <ArrowRight className="size-4" />
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </DashboardShell>
  );
}
