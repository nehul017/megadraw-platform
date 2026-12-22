import { ArrowDownToLine, ArrowUpFromLine, Bitcoin, Lock } from "lucide-react";
import { WalletBalanceCard } from "@/components/casino/finance-cards";
import { TransactionTable } from "@/components/casino/transaction-table";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Button } from "@/components/ui/button";
import { dashboardSidebarItems } from "@/features/dashboard/dashboard-sidebar";
import { HistoryPages, type HistoryQuery } from "@/features/dashboard/history-nav";
import { memberData, pageNumber } from "@/features/dashboard/member";
import { WalletTabs } from "@/features/dashboard/wallet-tabs";
import { getMyTransactions, getWallets } from "@/services/finance";

export const metadata = { title: "Crypto balance" };
export const dynamic = "force-dynamic";

const path = "/dashboard/wallet/crypto";

export default async function CryptoWalletPage({ searchParams }: { searchParams: HistoryQuery }) {
  const page = pageNumber((await searchParams).page);
  const [wallets, history] = await memberData(path, Promise.all([getWallets(), getMyTransactions({ page, kind: "crypto" })]));
  const { policy } = wallets;
  return (
    <DashboardShell title="Crypto Balance" description="Your crypto, kept completely separate from demo credits." badge="Finance" icon={Bitcoin} items={dashboardSidebarItems}>
      <WalletTabs active={path} />
      <div role="note" className="mb-6 flex gap-3 rounded-2xl border border-gold/30 bg-gold/8 p-4 text-sm text-gold">
        <Lock className="mt-0.5 size-4 shrink-0" />
        <p>
          Adding, withdrawing and playing with crypto is switched off for now. It stays off until all the required legal approvals are in place.
          MegaDraw will never ask for your private keys or recovery phrase.
          {policy.simulatedCryptoEnabled ? " Any balance shown here is a test balance only." : ""}
        </p>
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        {wallets.crypto.map(({ asset, account }) => (
          <WalletBalanceCard key={asset.key} account={account} asset={asset}
            footer={
              <div className="space-y-2">
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" disabled title="Disabled until a provider is approved"><ArrowDownToLine className="size-4" />Deposit</Button>
                  <Button size="sm" variant="outline" disabled title="Disabled until a provider is approved"><ArrowUpFromLine className="size-4" />Withdraw</Button>
                </div>
                <p className="text-sm text-mist">Coming later</p>
              </div>
            } />
        ))}
      </div>
      <h2 className="mt-8 mb-3 text-xl font-semibold">Crypto activity</h2>
      <TransactionTable items={history.items} empty="No crypto activity yet." />
      <HistoryPages path={path} page={page} hasMore={page < history.pagination.pages} />
    </DashboardShell>
  );
}
