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
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <section className="grid gap-4 sm:grid-cols-3 lg:col-span-2">
          {links.map(({ label, description, href, icon: Icon }) => (
            <Link key={href} href={href} className="casino-panel flex items-center gap-4 rounded-xl p-5 transition hover:-translate-y-0.5 hover:border-gold-bright">
              <Icon className="size-6 shrink-0 text-gold" aria-hidden />
              <div className="flex-1">
                <h2 className="type-section">{label}</h2>
                <p className="mt-1 text-mist">{description}</p>
              </div>
              <ChevronRight className="size-5 shrink-0 text-gold" aria-hidden />
            </Link>
          ))}
        </section>
        <PreferenceForm hideContactDetails={preferences.hideContactDetails} reduceMotion={preferences.reduceMotion} />
        <ParticipationBreak pausedUntil={preferences.pausedUntil} />
      </div>
    </DashboardShell>
  );
}
