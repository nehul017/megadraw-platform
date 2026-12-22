import { ReceiptText } from "lucide-react";
import Link from "next/link";
import { TransactionTable } from "@/components/casino/transaction-table";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { adminSidebarFor } from "@/features/admin/admin-sidebar";
import { requireAdminUser } from "@/features/admin/admin-gate";
import { ReverseTransactionButton } from "@/features/admin/finance-actions";
import { getLedger } from "@/services/finance";
import { ledgerTypeLabels } from "@/types/finance";

export const metadata = { title: "Ledger" };
export const dynamic = "force-dynamic";

type Query = Promise<{ page?: string; type?: string; kind?: string; userId?: string; tableId?: string }>;

export default async function AdminTransactionsPage({ searchParams }: { searchParams: Query }) {
  const user = await requireAdminUser("/admin/transactions");
  const q = await searchParams;
  const page = Math.max(1, Number(q.page) || 1);
  const valid = (v?: string) => (v && /^[a-f0-9]{24}$/i.test(v) ? v : undefined);
  const filters = {
    page,
    type: q.type && /^[A-Z_]+$/.test(q.type) ? q.type : undefined,
    kind: q.kind === "internal" || q.kind === "crypto" ? q.kind : undefined,
    userId: valid(q.userId), tableId: valid(q.tableId),
  };
  const ledger = await getLedger(filters);
  const url = (patch: Record<string, string | number | undefined>) => {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...filters, ...patch })) if (v !== undefined && v !== "") params.set(k, String(v));
    return `/admin/transactions?${params}`;
  };

  return (
    <DashboardShell title="Ledger" description="Immutable double-entry journal across both wallet systems. Corrections are compensating entries only." badge="Finance" icon={ReceiptText} items={adminSidebarFor(user.role)} variant="admin">
      <form className="mb-5 flex flex-wrap items-end gap-3 casino-panel rounded-xl p-5 text-sm" action="/admin/transactions">
        <label className="flex flex-col gap-1"><span className="text-[0.8125rem] text-mist">Type</span>
          <select name="type" defaultValue={filters.type ?? ""} className="h-10 rounded-xl border border-line bg-ink-2 px-3">
            <option value="">All types</option>
            {ledger.types.map((t) => <option key={t} value={t}>{ledgerTypeLabels[t] ?? t}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1"><span className="text-[0.8125rem] text-mist">Ledger</span>
          <select name="kind" defaultValue={filters.kind ?? ""} className="h-10 rounded-xl border border-line bg-ink-2 px-3">
            <option value="">Both</option><option value="internal">Internal credits</option><option value="crypto">Crypto</option>
          </select>
        </label>
        <label className="flex flex-col gap-1"><span className="text-[0.8125rem] text-mist">User ID</span>
          <input name="userId" defaultValue={filters.userId ?? ""} className="h-10 w-56 rounded-xl border border-line bg-ink-2 px-3" />
        </label>
        <label className="flex flex-col gap-1"><span className="text-[0.8125rem] text-mist">Table ID</span>
          <input name="tableId" defaultValue={filters.tableId ?? ""} className="h-10 w-56 rounded-xl border border-line bg-ink-2 px-3" />
        </label>
        <button className="h-10 rounded-xl bg-accent px-4 font-semibold text-ink">Filter</button>
        <Link href="/admin/transactions" className="h-10 px-2 leading-10 text-mist hover:text-paper">Reset</Link>
      </form>
      <TransactionTable items={ledger.items} perspective="staff"
        actions={user.role === "super_admin" ? (tx) => <ReverseTransactionButton tx={tx} /> : undefined} />
      <nav className="mt-4 flex items-center justify-center gap-4 text-sm text-mist" aria-label="Pages">
        {page > 1 && <Link className="text-accent" href={url({ page: page - 1 })}>Previous</Link>}
        <span>Page {page} of {Math.max(1, ledger.pagination.pages)}, {ledger.pagination.total} entries</span>
        {page < ledger.pagination.pages && <Link className="text-accent" href={url({ page: page + 1 })}>Next</Link>}
      </nav>
    </DashboardShell>
  );
}
