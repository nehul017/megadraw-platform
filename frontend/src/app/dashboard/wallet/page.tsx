import { Bitcoin, Lock, Wallet } from "lucide-react";
import Link from "next/link";
import { DemoCreditNotice, WalletBalanceCard } from "@/components/casino/finance-cards";
import { TransactionTable } from "@/components/casino/transaction-table";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Badge } from "@/components/ui/badge";
import { ClaimCreditsButton } from "@/features/dashboard/claim-credits-button";
import { dashboardSidebarItems } from "@/features/dashboard/dashboard-sidebar";
import { memberData } from "@/features/dashboard/member";
import { WalletTabs } from "@/features/dashboard/wallet-tabs";
import { getMyTransactions, getWallets } from "@/services/finance";
import { assetAmount } from "@/types/finance";

export const metadata = { title: "My wallet" };
export const dynamic = "force-dynamic";

const path = "/dashboard/wallet";

export default async function WalletOverviewPage() {
  const [wallets, recent] = await memberData(path, Promise.all([getWallets(), getMyTransactions({ page: 1 })]));
  const policy = wallets.policy;
  const cryptoOn = policy.simulatedCryptoEnabled || policy.cryptoDepositsEnabled || policy.cryptoWithdrawalsEnabled;
  return (
    <DashboardShell title="Wallet" description="Demo credits pay entry fees and bids. Prizes you win land here too." badge="Wallet" icon={Wallet} items={dashboardSidebarItems}>
      <WalletTabs active={path} />
      <WalletBalanceCard account={wallets.internal}
        footer={<ClaimCreditsButton amount={policy.demoGrantAmount} enabled={policy.demoCreditsEnabled} />} />
      <div className="mt-6 grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_23rem]">
        <section>
          <div className="mb-3 flex items-end justify-between gap-3">
            <h2 className="type-section">Recent credit history</h2>
            <Link href="/dashboard/transactions" className="font-bold text-gold-bright hover:underline">See all</Link>
          </div>
          <TransactionTable items={recent.items.slice(0, 8)} />
        </section>
        <aside className="space-y-4">
          <DemoCreditNotice />
          <section className="casino-panel rounded-xl p-5">
            <div className="flex items-start justify-between gap-3">
              <h2 className="flex items-center gap-2.5 type-section"><Bitcoin className="size-6 text-[#c4b1ff]" aria-hidden /> Crypto</h2>
              <Badge tone="violet">{cryptoOn ? "Test mode" : "Turned off"}</Badge>
            </div>
            <p className="mt-2 text-mist">Always kept separate from demo credits, and the two can never be swapped.</p>
            {wallets.crypto.length ? (
              <ul className="mt-3 divide-y">
                {wallets.crypto.map(({ asset, account }) => (
                  <li key={asset.key} className="flex items-center justify-between gap-3 py-2.5">
                    <span>
                      <strong>{asset.symbol}</strong>
                      {wallets.crypto.filter((c) => c.asset.symbol === asset.symbol).length > 1 && <span className="text-sm text-mist"> {asset.network}</span>}
                    </span>
                    <span className="type-money">{assetAmount(account.available, asset.symbol)}</span>
                  </li>
                ))}
              </ul>
            ) : null}
            <p className="mt-3 flex items-start gap-2 text-[0.9375rem] text-mist">
              <Lock className="mt-1 size-4 shrink-0 text-[#c4b1ff]" aria-hidden />
              You can&apos;t add, withdraw or play with crypto yet. We&apos;ll never ask for your private keys.
            </p>
            <Link href="/dashboard/wallet/crypto" className="mt-3 inline-flex min-h-11 items-center font-bold text-[#c4b1ff] hover:underline">More about crypto</Link>
          </section>
        </aside>
      </div>
    </DashboardShell>
  );
}
