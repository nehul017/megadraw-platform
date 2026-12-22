import { BellRing } from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { adminSidebarFor } from "@/features/admin/admin-sidebar";
import { requireAdminUser } from "@/features/admin/admin-gate";
import { BroadcastForm } from "@/features/admin/broadcast-form";

export const metadata = { title: "Admin · Notifications" };
export const dynamic = "force-dynamic";

export default async function AdminNotificationsPage() {
  const user = await requireAdminUser("/admin/notifications");

  return (
    <DashboardShell
      title="Broadcasts"
      description="Send an announcement to active members according to their notification preferences. Every broadcast is audited."
      badge="Notifications"
      icon={BellRing}
      items={adminSidebarFor(user.role)}
      variant="admin"
    >
      <BroadcastForm />
    </DashboardShell>
  );
}
