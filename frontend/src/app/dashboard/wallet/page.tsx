import { ArrowRight, Bitcoin, Coins, Lock, Wallet } from "lucide-react";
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
    <DashboardShell title="My Balance" description="Your demo credits for playing, and your crypto balance when it is switched on." badge="Wallet" icon={Wallet} items={dashboardSidebarItems}>
      <WalletTabs active={path} />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <WalletBalanceCard account={wallets.internal}
          footer={<ClaimCreditsButton amount={policy.demoGrantAmount} enabled={policy.demoCreditsEnabled} />} />
        <section className="casino-panel rounded-2xl border-accent-2/30 p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-xl bg-accent-2/15 text-accent-2"><Bitcoin className="size-5" /></span>
              <div>
                <p className="font-display text-xl font-semibold">Crypto Balance</p>
                <p className="text-sm text-mist">Kept separate from demo credits</p>
              </div>
            </div>
            <Badge tone="violet">{cryptoOn ? "Test mode" : "Coming later"}</Badge>
          </div>
          {wallets.crypto.length ? (
            <ul className="mt-4 divide-y divide-line-soft">
              {wallets.crypto.map(({ asset, account }) => (
                <li key={asset.key} className="flex items-center justify-between gap-3 py-2.5 text-base">
                  <span>
                    <strong>{asset.symbol}</strong>
                    {wallets.crypto.filter((c) => c.asset.symbol === asset.symbol).length > 1 && <span className="text-sm text-mist"> · {asset.network}</span>}
                  </span>
                  <span className="type-money">{assetAmount(account.available, asset.symbol)}</span>
                </li>
              ))}
            </ul>
          ) : null}
          <p className="mt-4 flex items-start gap-2 rounded-xl bg-black/30 p-3 text-sm text-mist">
            <Lock className="mt-0.5 size-4 shrink-0 text-accent-2" />
            You can&apos;t add, withdraw or play with crypto yet. We&apos;ll never ask for your private keys.
          </p>
          <Link href="/dashboard/wallet/crypto" className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-[#c4b1ff]">More about crypto <ArrowRight className="size-4" /></Link>
        </section>
      </div>

      <section className="mt-5 rounded-2xl border border-gold/20 bg-black/25 p-5">
        <h2 className="flex items-center gap-2 text-xl font-semibold"><Coins className="size-5 text-gold" /> What&apos;s the difference?</h2>
        <ul className="mt-3 grid gap-3 text-base text-mist md:grid-cols-2">
          <li><strong className="text-paper">Demo credits</strong> are play money. Use them for entry fees and bids. Prizes you win are paid in credits.</li>
          <li><strong className="text-paper">Crypto</strong> is a separate balance for later. It is never mixed with demo credits and can&apos;t be swapped.</li>
        </ul>
      </section>

      <DemoCreditNotice className="mt-5" />

      <section className="mt-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-xl font-semibold">Recent activity</h2>
          <Link href="/dashboard/transactions" className="flex items-center gap-1 text-base font-bold text-gold">See all <ArrowRight className="size-4" /></Link>
        </div>
        <TransactionTable items={recent.items.slice(0, 8)} />
      </section>
    </DashboardShell>
  );
}
