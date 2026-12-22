import { User } from "lucide-react";
import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { dashboardSidebarItems } from "@/features/dashboard/dashboard-sidebar";
import { memberData, memberPreferences } from "@/features/dashboard/member";
import { ProfileForm } from "@/features/dashboard/profile-form";
import { ProfilePhoto } from "@/features/dashboard/profile-photo";
import { ResendVerificationButton } from "@/features/auth/resend-verification-button";
import { getCurrentUser } from "@/services/auth";

export const metadata = { title: "Profile" };
export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard/profile");
  const preferences = await memberData("/dashboard/profile", memberPreferences());

  return (
    <DashboardShell
      title="Your profile"
      description="Manage your photo, contact information and verification status."
      badge="Account"
      icon={User}
      items={dashboardSidebarItems}
    >
      <ProfilePhoto user={user} photo={preferences.photo} />
      <ProfileForm user={user} mobileVerified={preferences.mobileVerified} />
      {!user.emailVerified && <div className="mt-5"><ResendVerificationButton /></div>}
    </DashboardShell>
  );
}
