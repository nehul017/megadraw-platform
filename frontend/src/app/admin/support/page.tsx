import { Headset } from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { requireAdminUser } from "@/features/admin/admin-gate";
import { adminSidebarFor } from "@/features/admin/admin-sidebar";
import { TicketInbox, type InboxParams } from "@/features/support/ticket-inbox";

export const metadata = { title: "Admin · Support" };
export const dynamic = "force-dynamic";

export default async function AdminSupportPage({ searchParams }: { searchParams: Promise<InboxParams> }) {
  const user = await requireAdminUser("/admin/support");
  return (
    <DashboardShell
      title="Support inbox"
      description="Review guest and member requests, reply to conversations and update ticket status."
      badge="Support desk"
      icon={Headset}
      items={adminSidebarFor(user.role)}
      variant="admin"
    >
      <TicketInbox staff params={await searchParams} />
    </DashboardShell>
  );
}
