import { Activity } from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { dashboardSidebarItems } from "@/features/dashboard/dashboard-sidebar";
import { HistoryPages, type HistoryQuery } from "@/features/dashboard/history-nav";
import { memberData, pageNumber } from "@/features/dashboard/member";
import { ActivityList } from "@/features/dashboard/member-lists";
import { getActivityFeed } from "@/services/me";

export const metadata = { title: "Activity" };
const path = "/dashboard/activity";

export default async function ActivityPage({ searchParams }: { searchParams: HistoryQuery }) {
  const page = pageNumber((await searchParams).page);
  const { items, hasMore } = await memberData(path, getActivityFeed(page));
  return (
    <DashboardShell title="Activity" icon={Activity} badge="History" items={dashboardSidebarItems}
      description="Your recent sign-ins, table entries and account changes.">
      <section className="rounded-xl border border-line bg-surface px-4 sm:px-6">
        <ActivityList items={items} />
      </section>
      <HistoryPages page={page} hasMore={hasMore} path={path} />
    </DashboardShell>
  );
}
