import { CheckCircle2, Circle, Lock, Scale } from "lucide-react";
import Link from "next/link";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { adminSidebarFor } from "@/features/admin/admin-sidebar";
import { requireAdminUser } from "@/features/admin/admin-gate";
import { getCompliance } from "@/services/finance";

export const metadata = { title: "Compliance" };
export const dynamic = "force-dynamic";

const flagLabels: Record<string, string> = {
  allowPaidEntry: "Paid entry", allowDeposits: "Deposits", allowWithdrawals: "Withdrawals", allowPayouts: "Monetary payouts",
  allowCrypto: "Crypto", allowRealMoney: "Real-money wagering", allowRealMoneyPrizes: "Real-money prizes",
  allowRealMoneyWallet: "Real-money wallet", allowPaymentGateway: "Payment gateway", allowCashOut: "Cash out",
};

export default async function AdminCompliancePage() {
  const user = await requireAdminUser("/admin/compliance");
  const report = await getCompliance();
  return (
    <DashboardShell title="Compliance" description="Regulatory controls and the prerequisites that must be verified before any monetary feature could be considered." badge="Controls" icon={Scale} items={adminSidebarFor(user.role)} variant="admin">
      <div className="space-y-5">
        <section className="rounded-xl border border-gold/50 bg-[#33260d] p-5">
          <h2 className="flex items-center gap-2 font-semibold text-gold"><Lock className="size-4" />Monetary features are locked off</h2>
          <p className="mt-2 text-sm text-mist">
            These flags are enforced by the server and cannot be switched on from the admin console. Enabling any of them requires jurisdiction-specific legal authorisation,
            licensed and approved payment or custody providers, and a code change reviewed against this checklist. Crypto-based participation is not exempt from gambling or financial regulation.
          </p>
          <ul className="mt-4 grid gap-2 sm:grid-cols-3">
            {Object.entries(report.moneyFlags).map(([key, on]) => (
              <li key={key} className="flex items-center justify-between rounded-xl border border-line bg-surface px-3 py-2 text-sm">
                {flagLabels[key] ?? key}<span className={on ? "font-semibold text-rose" : "font-semibold text-accent"}>{on ? "ON" : "Disabled"}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="casino-panel rounded-xl p-5">
          <h2 className="text-lg font-bold">Launch prerequisites</h2>
          <p className="mt-1 text-sm text-mist">Items are marked complete only from verified system state. Legal and provider approvals cannot be self-certified here.</p>
          <ul className="mt-4 space-y-2">
            {report.prerequisites.map((p) => (
              <li key={p.key} className="flex items-start gap-3 text-sm">
                {p.done ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-accent" /> : <Circle className="mt-0.5 size-4 shrink-0 text-mist" />}
                <span className={p.done ? "" : "text-mist"}>{p.label}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="grid gap-5 md:grid-cols-2">
          <div className="casino-panel rounded-xl p-5">
            <h2 className="text-lg font-bold">Player protection</h2>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-mist">Minimum age</dt><dd>{report.controls.minAge}+</dd></div>
              <div className="flex justify-between"><dt className="text-mist">Age verification</dt><dd className="capitalize">{report.controls.ageVerification.replace(/_/g, " ")}</dd></div>
              <div className="flex justify-between"><dt className="text-mist">Identity verification</dt><dd className="capitalize">{report.controls.identityVerification.replace(/_/g, " ")}</dd></div>
              <div className="flex justify-between"><dt className="text-mist">Email verification required</dt><dd>{report.controls.requireEmailVerification ? "Yes" : "No"}</dd></div>
              <div className="flex justify-between"><dt className="text-mist">Participation breaks</dt><dd>{report.controls.participationBreaks ? "Available" : "Off"}</dd></div>
            </dl>
          </div>
          <div className="casino-panel rounded-xl p-5">
            <h2 className="text-lg font-bold">Jurisdictions</h2>
            <dl className="mt-3 space-y-2 text-sm">
              <div><dt className="text-mist">Allowed</dt><dd>{report.controls.jurisdictionsAllowed.length ? report.controls.jurisdictionsAllowed.join(", ") : "All not blocked"}</dd></div>
              <div><dt className="text-mist">Blocked</dt><dd>{report.controls.jurisdictionsBlocked.length ? report.controls.jurisdictionsBlocked.join(", ") : "None"}</dd></div>
            </dl>
            {user.role === "super_admin" && <Link href="/admin/settings" className="mt-4 inline-block text-sm text-accent hover:underline">Edit in settings</Link>}
          </div>
        </section>

        <section className="casino-panel rounded-xl p-5 text-sm">
          <h2 className="text-lg font-bold">Wallet policy</h2>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {Object.entries(report.wallet).filter(([, v]) => typeof v === "boolean").map(([k, v]) => (
              <li key={k} className="flex justify-between rounded-lg bg-ink-2/60 px-3 py-2"><span className="text-mist first-letter:uppercase">{k.replace(/([A-Z])/g, " $1").toLowerCase()}</span><span>{v ? "On" : "Off"}</span></li>
            ))}
          </ul>
          <p className="mt-3 text-[0.8125rem] text-mist">Replica-set transactions: {report.replicaSet ? "available" : "not available, so charged joins are refused in production"}.</p>
        </section>
      </div>
    </DashboardShell>
  );
}
