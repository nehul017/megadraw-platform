import { Sparkles } from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { adminSidebarFor } from "@/features/admin/admin-sidebar";
import { requireAdminUser } from "@/features/admin/admin-gate";
import { TableBuilder } from "@/features/admin/table-builder";

export const metadata = { title: "Create table" };
export const dynamic = "force-dynamic";

export default async function CreateTablePage() {
  const user = await requireAdminUser("/admin/tables/create");

  return (
    <DashboardShell
      title="Casino table builder"
      description="Configure presentation, participation, bidding, winners and payouts. Save a private draft or publish a demo-credit table."
      badge="New"
      icon={Sparkles}
      items={adminSidebarFor(user.role)}
      variant="admin"
    >
      <TableBuilder />
    </DashboardShell>
  );
}
