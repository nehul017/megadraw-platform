import { ShieldCheck } from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { dashboardSidebarItems } from "@/features/dashboard/dashboard-sidebar";
import { SecurityPanel } from "@/features/dashboard/security-panel";
import { memberData } from "@/features/dashboard/member";
import { getSessions } from "@/services/me";

export const metadata = { title: "Security" };
export const dynamic = "force-dynamic";

export default async function SecurityPage() {
  const sessions = await memberData("/dashboard/security", getSessions());

  return (
    <DashboardShell
      title="Account security"
      description="Change your password and manage every signed-in device."
      badge="Security"
      icon={ShieldCheck}
      items={dashboardSidebarItems}
    >
      <SecurityPanel sessions={sessions} />
    </DashboardShell>
  );
}
