import { Dice6 } from "lucide-react";
import Link from "next/link";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Badge } from "@/components/ui/badge";
import { adminSidebarFor } from "@/features/admin/admin-sidebar";
import { requireAdminUser } from "@/features/admin/admin-gate";
import { DrawActions } from "@/features/admin/draw-actions";
import { formatDateTime } from "@/lib/format";
import { listAdminDraws } from "@/services/admin";

export const metadata = { title: "Admin · Draws" };
export const dynamic = "force-dynamic";

const toneByStatus: Record<string, "emerald" | "violet" | "gold" | "slate" | "rose"> = {
  published: "emerald",
  scheduled: "gold",
  processing: "violet",
  cancelled: "rose",
  locked: "slate",
};

export default async function AdminDrawsPage({ searchParams }: {
  searchParams: Promise<{ page?: string; status?: string }>;
}) {
  const user = await requireAdminUser("/admin/draws");
  const params = await searchParams;
  const status = params.status && Object.hasOwn(toneByStatus, params.status) ? params.status : "";
  const page = Math.max(1, parseInt(params.page || "1", 10) || 1);
  const data = await listAdminDraws({ pageSize: 30, page, status: status || undefined });

  return (
    <DashboardShell
      title="Draws"
      description="Review schedules, inspect frozen entries and verify results before publication."
      badge="Draw engine"
      icon={Dice6}
      items={adminSidebarFor(user.role)}
      variant="admin"
    >
      <nav className="mb-4 flex flex-wrap gap-2" aria-label="Filter draws">
        {["", "scheduled", "processing", "locked", "published", "cancelled"].map(value => (
          <Link key={value} href={value ? `/admin/draws?status=${value}` : "/admin/draws"}
            aria-current={status === value ? "page" : undefined}
            className={`rounded-xl border px-3 py-2 text-xs font-medium capitalize ${status === value ? "border-accent/30 bg-accent/10 text-accent" : "border-line text-mist hover:text-paper"}`}>
            {value === "processing" ? "Awaiting publication" : value || "All"}
          </Link>
        ))}
      </nav>
      <div className="overflow-x-auto rounded-xl border border-line bg-surface/50">
        <table className="w-full text-sm">
          <thead className="bg-ink-2/80 text-[11px] uppercase tracking-[0.14em] text-mist">
            <tr>
              <th className="px-4 py-3 text-left">Draw</th>
              <th className="px-4 py-3 text-left">Table</th>
              <th className="px-4 py-3 text-left">Status</th>
              <th className="px-4 py-3 text-left">Scheduled</th>
              <th className="px-4 py-3 text-left">Winners</th>
              <th className="px-4 py-3 text-left">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {data.items.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-mist">
                  No draws yet.
                </td>
              </tr>
            ) : (
              data.items.map((draw) => (
                <tr key={draw.id} className="text-paper">
                  <td className="px-4 py-3">
                    <Link
                      href={`/admin/draws/${draw.id}`}
                      className="font-mono text-xs whitespace-nowrap text-accent hover:underline"
                    >
                      {draw.identifier}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-paper">{draw.tableName}</td>
                  <td className="px-4 py-3">
                    <Badge tone={toneByStatus[draw.status] ?? "slate"}>
                      {draw.status === "processing" && "verifiedAt" in draw && draw.verifiedAt ? "verified" : draw.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-mist">
                    {formatDateTime(draw.scheduledAt)}
                  </td>
                  <td className="px-4 py-3 text-paper">{draw.winnerCount}</td>
                  <td className="px-4 py-3">
                    <DrawActions drawId={draw.id} status={draw.status} />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <nav aria-label="Draw pages" className="mt-4 flex items-center gap-4 text-sm text-mist">
        <span className="mr-auto">{data.pagination.total} draws</span>
        {page > 1 && <Link className="text-accent" href={`/admin/draws?status=${status}&page=${page - 1}`}>Previous</Link>}
        {page < data.pagination.pages && <Link className="text-accent" href={`/admin/draws?status=${status}&page=${page + 1}`}>Next</Link>}
      </nav>
    </DashboardShell>
  );
}
