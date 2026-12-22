import { Settings } from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { adminSidebarFor } from "@/features/admin/admin-sidebar";
import { requireAdminUser } from "@/features/admin/admin-gate";
import { SettingsForm } from "@/features/admin/settings-form";
import { getAdminSettings } from "@/services/admin";

export const metadata = { title: "Admin · Settings" };
export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const actor = await requireAdminUser("/admin/settings");
  const settings = await getAdminSettings();

  return (
    <DashboardShell
      title="Platform settings"
      description="Manage the MegaDraw identity, access rules and participation policy. Changes are audited."
      badge="Super admin"
      icon={Settings}
      items={adminSidebarFor(actor.role)}
      variant="admin"
    >
      <SettingsForm initial={settings} />
    </DashboardShell>
  );
}
