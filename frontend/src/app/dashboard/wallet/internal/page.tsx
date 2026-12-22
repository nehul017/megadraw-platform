import { Wallet } from "lucide-react";
import { DemoCreditNotice, WalletBalanceCard } from "@/components/casino/finance-cards";
import { TransactionTable } from "@/components/casino/transaction-table";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { ClaimCreditsButton } from "@/features/dashboard/claim-credits-button";
import { dashboardSidebarItems } from "@/features/dashboard/dashboard-sidebar";
import { HistoryPages, type HistoryQuery } from "@/features/dashboard/history-nav";
import { memberData, pageNumber } from "@/features/dashboard/member";
import { WalletTabs } from "@/features/dashboard/wallet-tabs";
import { getMyTransactions, getWallets } from "@/services/finance";

export const metadata = { title: "Demo credits" };
export const dynamic = "force-dynamic";

const path = "/dashboard/wallet/internal";

export default async function InternalWalletPage({ searchParams }: { searchParams: HistoryQuery }) {
  const page = pageNumber((await searchParams).page);
  const [wallets, history] = await memberData(path, Promise.all([getWallets(), getMyTransactions({ page, kind: "internal" })]));
  return (
    <DashboardShell title="Demo Credits" description="Play money for entry fees and bids. It has no cash value." badge="Wallet" icon={Wallet} items={dashboardSidebarItems}>
      <WalletTabs active={path} />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <WalletBalanceCard account={wallets.internal}
          footer={<ClaimCreditsButton amount={wallets.policy.demoGrantAmount} enabled={wallets.policy.demoCreditsEnabled} />} />
        <section className="casino-panel space-y-3 rounded-2xl p-5 text-base text-mist">
          <h2 className="text-xl font-semibold text-paper">How your credits work</h2>
          <p><strong className="text-paper">Ready to play</strong> credits can be used for an entry fee or a bid.</p>
          <p><strong className="text-paper">Held for your tables</strong> credits are set aside for tables you joined. You get them back if you leave before joining closes or the table is cancelled. After the draw they go into the prize pot.</p>
          <p>Prizes you win are added here automatically. Credits can&apos;t be withdrawn or swapped.</p>
        </section>
      </div>
      <DemoCreditNotice className="mt-5" />
      <h2 className="mt-8 mb-3 text-xl font-semibold">Credit history</h2>
      <TransactionTable items={history.items} empty="No credit activity yet." />
      <HistoryPages path={path} page={page} hasMore={page < history.pagination.pages} />
    </DashboardShell>
  );
}
