import { CheckCircle2, Wallet, XCircle } from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Badge } from "@/components/ui/badge";
import { adminSidebarFor } from "@/features/admin/admin-sidebar";
import { requireAdminUser } from "@/features/admin/admin-gate";
import { AllocateCreditsForm, ConfirmTransferButton, SimulateDepositForm } from "@/features/admin/finance-actions";
import { formatDateTime } from "@/lib/format";
import { getCryptoTransfers, getWalletOverview } from "@/services/finance";
import { assetAmount, credits, ledgerTypeLabels } from "@/types/finance";

export const metadata = { title: "Wallets" };
export const dynamic = "force-dynamic";

export default async function AdminWalletsPage() {
  const user = await requireAdminUser("/admin/wallets");
  const superAdmin = user.role === "super_admin";
  const [overview, transfers] = await Promise.all([getWalletOverview(), getCryptoTransfers().catch(() => [])]);
  const { policy, reconciliation } = overview;
  const fmt = (kind: string, asset: string, value: string) => (kind === "crypto" ? assetAmount(value, asset.split(":")[0]) : credits(value));

  return (
    <DashboardShell title="Wallets & reconciliation" description="Internal demo credits and crypto ledgers are reported separately and never merged." badge="Finance" icon={Wallet} items={adminSidebarFor(user.role)} variant="admin">
      <div className="space-y-5">
        <section className={`rounded-xl border p-5 ${reconciliation.balanced ? "border-accent/30 bg-accent/5" : "border-rose/40 bg-rose/10"}`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-lg font-bold">
              {reconciliation.balanced ? <CheckCircle2 className="size-5 text-accent" /> : <XCircle className="size-5 text-rose" />}
              Reconciliation {reconciliation.balanced ? "balanced" : "MISMATCH"}
            </h2>
            <span className="text-[0.8125rem] text-mist">{reconciliation.accountsChecked} accounts, checked {formatDateTime(reconciliation.checkedAt)}</span>
          </div>
          <p className="mt-2 text-sm text-mist">Every account projection is recomputed from committed journal postings, and every asset must net to zero across all accounts.</p>
          <ul className="mt-3 flex flex-wrap gap-2 text-[0.8125rem]">
            {reconciliation.assets.map((a) => (
              <li key={a.asset} className={`rounded-full border px-3 py-1 ${a.balanced ? "border-accent/30 text-accent" : "border-rose/40 text-rose"}`}>{a.asset}: net {a.net}</li>
            ))}
          </ul>
          {reconciliation.accounts.length > 0 && (
            <ul className="mt-3 space-y-1 text-[0.8125rem] text-rose">
              {reconciliation.accounts.map((a) => <li key={a.accountId}>{a.accountNumber} ({a.asset}): stored {a.available}/{a.reserved} vs ledger {a.ledgerAvailable}/{a.ledgerReserved}</li>)}
            </ul>
          )}
        </section>

        <section className="casino-panel rounded-xl p-5">
          <h2 className="text-lg font-bold">What is switched on</h2>
          <ul className="mt-3 grid gap-x-10 sm:grid-cols-2">
            {[
              ["Demo credits", policy.demoCreditsEnabled],
              ["Simulated crypto (dev)", policy.simulatedCryptoEnabled],
              ["Wallet conversion", policy.conversionEnabled],
              ["Crypto deposits", policy.cryptoDepositsEnabled],
              ["Crypto withdrawals", policy.cryptoWithdrawalsEnabled],
              ["Crypto participation", policy.cryptoParticipationEnabled],
              ["Real-money payouts", policy.realMoneyPayoutsEnabled],
              ["Crypto provider connected", overview.crypto.providerConnected],
            ].map(([label, on]) => (
              <li key={String(label)} className="flex items-center justify-between gap-3 border-t py-2.5">
                {label}<Badge tone={on ? "emerald" : "slate"}>{on ? "On" : "Off"}</Badge>
              </li>
            ))}
          </ul>
        </section>

        <section className="casino-panel rounded-xl p-5">
          <h2 className="text-lg font-bold">Balances by ledger</h2>
          <div className="desk-table mt-3 overflow-x-auto rounded-lg">
            <table className="w-full min-w-[560px] text-sm">
              <thead><tr><th>Ledger</th><th>Asset</th><th>Owner</th><th className="text-right">Accounts</th><th className="text-right">Available</th><th className="text-right">Reserved</th></tr></thead>
              <tbody className="divide-y divide-line-soft">
                {overview.balances.map((b) => (
                  <tr key={`${b.kind}-${b.asset}-${b.ownerType}`}>
                    <td className="py-2"><Badge tone={b.kind === "crypto" ? "violet" : "emerald"}>{b.kind}</Badge></td>
                    <td>{b.asset}</td><td className="capitalize">{b.ownerType}</td>
                    <td className="text-right tabular-nums">{b.accounts}</td>
                    <td className="text-right tabular-nums">{fmt(b.kind, b.asset, b.available)}</td>
                    <td className="text-right tabular-nums">{fmt(b.kind, b.asset, b.reserved)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-[0.8125rem] text-mist">System accounts (issuance, table pools, deductions, rounding reserve, simulated clearing) may hold negative or offsetting balances by design; each asset nets to zero.</p>
        </section>

        <section className="casino-panel rounded-xl p-5">
          <h2 className="text-lg font-bold">Last 30 days</h2>
          <ul className="mt-3 flex flex-wrap gap-2 text-[0.8125rem]">
            {overview.activity30d.length === 0 && <li className="text-mist">No ledger activity.</li>}
            {overview.activity30d.map((a) => <li key={a.type} className="rounded-full border border-line px-3 py-1">{ledgerTypeLabels[a.type] ?? a.type}: <strong>{a.count}</strong></li>)}
          </ul>
        </section>

        {superAdmin ? <AllocateCreditsForm /> : <p className="text-sm text-mist">Credit allocation, reversals and simulations are limited to super admins.</p>}

        <section className="casino-panel rounded-xl p-5">
          <h2 className="text-lg font-bold">Crypto assets</h2>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2">
            {overview.crypto.assets.map((a) => (
              <li key={a.key} className="rounded-xl border border-line-soft p-3 text-sm">
                <p className="font-semibold">{a.symbol}, {a.network}</p>
                <p className="text-[0.8125rem] text-mist">{a.name}, {a.decimals} decimals, {a.requiredConfirmations} confirmations, provider {a.provider}</p>
              </li>
            ))}
          </ul>
        </section>

        {superAdmin && policy.simulatedCryptoEnabled && <SimulateDepositForm assets={overview.crypto.assets} />}

        <section className="casino-panel rounded-xl p-5">
          <h2 className="text-lg font-bold">Crypto transfers ({overview.crypto.pendingTransfers} pending)</h2>
          {transfers.length === 0 ? <p className="mt-3 text-sm text-mist">No transfers recorded.</p> : (
            <div className="desk-table mt-3 overflow-x-auto rounded-lg">
              <table className="w-full min-w-[640px] text-sm">
                <thead><tr><th>Reference</th><th>Asset</th><th className="text-right">Amount</th><th>Confirmations</th><th>Status</th><th /></tr></thead>
                <tbody className="divide-y divide-line-soft">
                  {transfers.map((t) => (
                    <tr key={t.id}>
                      <td className="py-2 font-mono text-[0.8125rem]">{t.reference}</td>
                      <td>{t.asset}</td>
                      <td className="text-right tabular-nums">{assetAmount(t.amount, t.asset.split(":")[0])}</td>
                      <td className="tabular-nums">{t.confirmations}/{t.requiredConfirmations}</td>
                      <td className="space-x-1"><Badge tone={t.status === "confirmed" ? "emerald" : t.status === "pending" ? "gold" : "rose"}>{t.status}</Badge>{t.simulated && <Badge tone="violet">Simulated</Badge>}</td>
                      <td className="text-right">{superAdmin && t.status === "pending" && policy.simulatedCryptoEnabled && <ConfirmTransferButton id={t.id} required={t.requiredConfirmations} current={t.confirmations} />}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </DashboardShell>
  );
}
