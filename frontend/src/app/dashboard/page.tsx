import { DashboardView } from "@/features/dashboard/dashboard-view";
import { memberData, memberPreferences } from "@/features/dashboard/member";
import { getActivityFeed, getMemberDashboard } from "@/services/me";
import { getMyTransactions, getWallets } from "@/services/finance";

export const metadata = {
  title: "Dashboard",
};

export default async function DashboardPage() {
  const [data, preferences, activity, wallets, ledger] = await memberData("/dashboard", Promise.all([
    getMemberDashboard(), memberPreferences(), getActivityFeed(),
    // Finance panels degrade independently so the overview never fails on them.
    getWallets().catch(() => null), getMyTransactions({ page: 1 }).catch(() => null),
  ]));
  return <DashboardView data={data} preferences={preferences} activity={activity.items}
    wallets={wallets} transactions={ledger?.items.slice(0, 5) ?? []} />;
}
