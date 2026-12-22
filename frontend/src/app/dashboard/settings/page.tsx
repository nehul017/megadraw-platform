import { BellRing, ChevronRight, Settings, ShieldCheck, UserRound } from "lucide-react";
import Link from "next/link";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { dashboardSidebarItems } from "@/features/dashboard/dashboard-sidebar";
import { memberData, memberPreferences } from "@/features/dashboard/member";
import { PreferenceForm, ParticipationBreak } from "@/features/dashboard/settings-forms";

export const metadata = { title: "Settings" };
const links = [
  { label: "Account", description: "Profile photo, identity and contact details", icon: UserRound, href: "/dashboard/profile" },
  { label: "Security", description: "Password and active sessions", icon: ShieldCheck, href: "/dashboard/security" },
  { label: "Notifications", description: "Email and in-app notification preferences", icon: BellRing, href: "/dashboard/notifications" },
];

export default async function SettingsPage() {
  const preferences = await memberData("/dashboard/settings", memberPreferences());
  return (
    <DashboardShell title="Settings" icon={Settings} badge="Preferences" items={dashboardSidebarItems}>
      <div className="space-y-5">
        <section className="divide-y rounded-xl border border-line bg-surface px-5 sm:px-6">
          {links.map(({ label, description, href, icon: Icon }) => (
            <Link key={href} href={href} className="flex items-center gap-4 py-5 hover:text-accent">
              <Icon size={19} className="shrink-0 text-mist" />
              <div className="flex-1">
                <h2 className="font-semibold">{label}</h2>
                <p className="mt-1 text-sm text-mist">{description}</p>
              </div>
              <ChevronRight size={18} className="shrink-0 text-mist" />
            </Link>
          ))}
        </section>
        <PreferenceForm hideContactDetails={preferences.hideContactDetails} reduceMotion={preferences.reduceMotion} />
        <ParticipationBreak pausedUntil={preferences.pausedUntil} />
      </div>
    </DashboardShell>
  );
}
