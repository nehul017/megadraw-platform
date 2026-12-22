import { HandCoins } from "lucide-react";
import Link from "next/link";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Badge } from "@/components/ui/badge";
import { adminSidebarFor } from "@/features/admin/admin-sidebar";
import { requireAdminUser } from "@/features/admin/admin-gate";
import { SettleDrawButton } from "@/features/admin/finance-actions";
import { formatDateTime } from "@/lib/format";
import { getPayouts } from "@/services/finance";
import { credits } from "@/types/finance";

export const metadata = { title: "Payouts" };
export const dynamic = "force-dynamic";

export default async function AdminPayoutsPage() {
  const user = await requireAdminUser("/admin/payouts");
  const canWrite = ["admin", "super_admin"].includes(user.role);
  const { settlements, policy } = await getPayouts();
  return (
    <DashboardShell title="Payouts" description="Server-calculated settlements of published draws. Demo credits only; real-money payouts are disabled." badge="Finance" icon={HandCoins} items={adminSidebarFor(user.role)} variant="admin">
      {!policy.realMoneyPayoutsEnabled && (
        <p className="mb-5 rounded-xl border border-gold/50 bg-[#33260d] p-4 text-sm text-gold-bright">
          Real-money and crypto payouts are locked off. Settlements credit internal demo wallets only and are triggered automatically when a draw is published.
        </p>
      )}
      {settlements.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line p-10 text-center text-sm text-mist">No settlements yet. They appear after a demo-credit table’s draw is published.</p>
      ) : (
        <div className="space-y-3">
          {settlements.map((s) => (
            <article key={s.id} className="casino-panel rounded-xl p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">{s.tableName ?? "Table"}</p>
                  <Link href={`/admin/draws/${s.drawId}`} className="font-mono text-[0.8125rem] text-accent hover:underline">Draw {s.drawId}</Link>
                </div>
                <Badge tone={s.status === "completed" ? "emerald" : "gold"}>{s.status}</Badge>
              </div>
              <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-3 lg:grid-cols-6">
                <div><dt className="text-[0.8125rem] text-mist">Gross pool</dt><dd className="font-semibold tabular-nums">{credits(s.grossPool)}</dd></div>
                <div><dt className="text-[0.8125rem] text-mist">Deduction ({s.deductionPercent}%)</dt><dd className="font-semibold tabular-nums">{credits(s.deduction)}</dd></div>
                <div><dt className="text-[0.8125rem] text-mist">Distributable</dt><dd className="font-semibold tabular-nums">{credits(s.distributable)}</dd></div>
                <div><dt className="text-[0.8125rem] text-mist">Allocated</dt><dd className="font-semibold tabular-nums text-gold">{credits(s.allocated)}</dd></div>
                <div><dt className="text-[0.8125rem] text-mist">Rounding</dt><dd className="font-semibold tabular-nums">{credits(s.roundingRemainder)}</dd></div>
                <div><dt className="text-[0.8125rem] text-mist">Entries</dt><dd className="font-semibold">{s.capturedEntries} captured, {s.releasedEntries} released</dd></div>
              </dl>
              <p className="mt-3 break-all font-mono text-[0.8125rem] text-mist">Hash {s.verificationHash}, {s.completedAt ? `completed ${formatDateTime(s.completedAt)}` : "in progress"}</p>
              {canWrite && s.status !== "completed" && <div className="mt-3"><SettleDrawButton drawId={s.drawId} settled={false} /></div>}
            </article>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
