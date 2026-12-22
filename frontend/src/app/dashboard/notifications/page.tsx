import { BellRing } from "lucide-react";
import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { dashboardSidebarItems } from "@/features/dashboard/dashboard-sidebar";
import { NotificationsPanel } from "@/features/dashboard/notifications-panel";
import { getCurrentUser } from "@/services/auth";

export const metadata = { title: "Notifications" };
export const dynamic = "force-dynamic";

export default async function NotificationsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard/notifications");

  return (
    <DashboardShell
      title="Notifications"
      description="Manage how MegaDraw sends account alerts, table updates and draw results."
      badge="Inbox"
      icon={BellRing}
      items={dashboardSidebarItems}
    >
      <NotificationsPanel />
    </DashboardShell>
  );
}
