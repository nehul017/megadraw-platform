import { Coins } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { FigureBoard } from "@/components/desk/board";
import { TableTabs } from "@/components/desk/table-tabs";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { adminSidebarFor } from "@/features/admin/admin-sidebar";
import { requireAdminUser } from "@/features/admin/admin-gate";
import { formatDateTime } from "@/lib/format";
import { getAdminTable } from "@/services/admin";
import { ApiError } from "@/services/api-error";
import { getTableBids } from "@/services/finance";
import { credits } from "@/types/finance";

export const metadata = { title: "Table bids" };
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
    <DashboardShell title={table.name} description="Reserved, captured and released bids. Bids never influence winner selection." badge="Bids" icon={Coins} items={adminSidebarFor(user.role)} variant="admin"
      action={<ButtonLink href={`/admin/tables/${id}`} size="sm" variant="secondary">Back to table</ButtonLink>}>
      <TableTabs id={id} participants={canSeeUsers || undefined} bids />
      <FigureBoard className="mb-5" items={(["reserved", "captured", "released"] as const).map((status) => {
        const row = bids.totals.find((t) => t.status === status);
        return { label: { reserved: "Held", captured: "In the pot", released: "Returned" }[status], value: credits(row?.amount ?? "0"), hint: `${row?.count ?? 0} bids` };
      })} />
      {bids.items.length === 0 ? <p className="rounded-xl border border-dashed border-line p-10 text-center text-sm text-mist">No bids on this table.</p> : (
        <div className="desk-table casino-panel overflow-x-auto rounded-xl">
          <table className="w-full min-w-[640px] text-sm">
            <thead><tr><th>Reference</th>{canSeeUsers && <th>Member</th>}<th>Bid #</th><th className="text-right">Amount</th><th>Status</th><th>Placed (UTC)</th></tr></thead>
            <tbody className="divide-y divide-line-soft">
              {bids.items.map((b) => (
                <tr key={b.id}>
                  <td className="px-4 py-2.5 font-mono text-[0.8125rem]">{b.reference}</td>
                  {canSeeUsers && <td><Link href={`/admin/users/${b.userId}`} className="font-mono text-[0.8125rem] text-accent hover:underline">{b.userId.slice(-8)}</Link></td>}
                  <td>{b.sequence}</td>
                  <td className="text-right tabular-nums">{credits(b.amount)}</td>
                  <td><Badge tone={b.status === "reserved" ? "gold" : b.status === "captured" ? "emerald" : "slate"}>{b.status}</Badge></td>
                  <td className="text-[0.8125rem] text-mist">{formatDateTime(b.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <nav className="mt-4 flex justify-center gap-4 text-sm" aria-label="Pages">
        {page > 1 && <Link className="text-accent" href={`?page=${page - 1}`}>Previous</Link>}
        {page < bids.pagination.pages && <Link className="text-accent" href={`?page=${page + 1}`}>Next</Link>}
      </nav>
    </DashboardShell>
  );
}
