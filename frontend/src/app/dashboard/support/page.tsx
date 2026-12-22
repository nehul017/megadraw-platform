import { CircleHelp, LifeBuoy } from "lucide-react";
import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { ButtonLink } from "@/components/ui/button";
import { dashboardSidebarItems } from "@/features/dashboard/dashboard-sidebar";
import { TicketInbox, type InboxParams } from "@/features/support/ticket-inbox";
import { getCurrentUser } from "@/services/auth";

export const metadata = { title: "Support" };
export const dynamic = "force-dynamic";

export default async function SupportPage({ searchParams }: { searchParams: Promise<InboxParams> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard/support");

  return (
    <DashboardShell
      title="Support"
      description="Ask the MegaDraw team a question and track replies in your private inbox."
      badge="Member help"
      icon={LifeBuoy}
      items={dashboardSidebarItems}
      action={<ButtonLink href="/help" size="sm" variant="outline"><CircleHelp className="size-4" aria-hidden />Help center</ButtonLink>}
    >
      <TicketInbox params={await searchParams} />
    </DashboardShell>
  );
}
