import { Coins } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Badge } from "@/components/ui/badge";
import { adminSidebarFor } from "@/features/admin/admin-sidebar";
import { requireAdminUser } from "@/features/admin/admin-gate";
import { formatDateTime } from "@/lib/format";
import { getAdminTable } from "@/services/admin";
import { ApiError } from "@/services/api-error";
import { getTableBids } from "@/services/finance";
import { credits } from "@/types/finance";

export const metadata = { title: "Admin · Table bids" };
export const dynamic = "force-dynamic";

export default async function AdminTableBidsPage({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<{ page?: string }>;
}) {
  const { id } = await params;
  const user = await requireAdminUser(`/admin/tables/${id}/bids`);
  if (!/^[a-f0-9]{24}$/i.test(id)) notFound();
  const page = Math.max(1, Number((await searchParams).page) || 1);
  let table;
  try {
    table = (await getAdminTable(id)).table;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
  const bids = await getTableBids(id, page);
  const canSeeUsers = ["admin", "super_admin"].includes(user.role);

  return (
    <DashboardShell title={`${table.name} · bids`} description="Reserved, captured and released bids. Bids never influence winner selection." badge="Bids" icon={Coins} items={adminSidebarFor(user.role)} variant="admin"
      action={<Link href={`/admin/tables/${id}`} className="text-sm text-accent">← Back to table</Link>}>
      <section className="mb-5 grid gap-3 sm:grid-cols-3">
        {(["reserved", "captured", "released"] as const).map((status) => {
          const row = bids.totals.find((t) => t.status === status);
          return (
            <div key={status} className="rounded-2xl border border-line bg-surface p-4">
              <p className="text-xs text-mist capitalize">{status}</p>
              <p className="mt-1 text-xl font-semibold tabular-nums">{credits(row?.amount ?? "0")}</p>
              <p className="text-xs text-mist">{row?.count ?? 0} bids</p>
            </div>
          );
        })}
      </section>
      {bids.items.length === 0 ? <p className="rounded-2xl border border-dashed border-line p-10 text-center text-sm text-mist">No bids on this table.</p> : (
        <div className="overflow-x-auto rounded-2xl border border-line">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-ink-2 text-left text-xs text-mist"><tr><th className="px-4 py-3">Reference</th>{canSeeUsers && <th>Member</th>}<th>Bid #</th><th className="text-right">Amount</th><th>Status</th><th>Placed (UTC)</th></tr></thead>
            <tbody className="divide-y divide-line-soft">
              {bids.items.map((b) => (
                <tr key={b.id}>
                  <td className="px-4 py-2.5 font-mono text-xs">{b.reference}</td>
                  {canSeeUsers && <td><Link href={`/admin/users/${b.userId}`} className="font-mono text-xs text-accent hover:underline">{b.userId.slice(-8)}</Link></td>}
                  <td>{b.sequence}</td>
                  <td className="text-right tabular-nums">{credits(b.amount)}</td>
                  <td><Badge tone={b.status === "reserved" ? "gold" : b.status === "captured" ? "emerald" : "slate"}>{b.status}</Badge></td>
                  <td className="text-xs text-mist">{formatDateTime(b.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <nav className="mt-4 flex justify-center gap-4 text-sm" aria-label="Pages">
        {page > 1 && <Link className="text-accent" href={`?page=${page - 1}`}>← Previous</Link>}
        {page < bids.pagination.pages && <Link className="text-accent" href={`?page=${page + 1}`}>Next →</Link>}
      </nav>
    </DashboardShell>
  );
}
