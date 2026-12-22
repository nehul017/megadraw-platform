import { Trophy } from "lucide-react";
import Link from "next/link";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { adminSidebarFor } from "@/features/admin/admin-sidebar";
import { requireAdminUser } from "@/features/admin/admin-gate";
import { formatDateTime } from "@/lib/format";
import { listAdminDraws } from "@/services/admin";

export const metadata = { title: "Admin · Results" };
export const dynamic = "force-dynamic";

export default async function AdminResultsPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const user = await requireAdminUser("/admin/results");
  const page = Math.max(1, parseInt((await searchParams).page || "1", 10) || 1);
  const { items: draws, pagination } = await listAdminDraws({ page, pageSize: 30, status: "published" });

  return (
    <DashboardShell
      title="Published results"
      description="Audited draw results sorted by publication time. Each entry links to its verification report."
      badge="History"
      icon={Trophy}
      items={adminSidebarFor(user.role)}
      variant="admin"
    >
      <div className="overflow-x-auto rounded-xl border border-line bg-surface/50">
        <table className="w-full text-sm">
          <thead className="bg-ink-2/80 text-[11px] uppercase tracking-[0.14em] text-mist">
            <tr>
              <th className="px-4 py-3 text-left">Draw</th>
              <th className="px-4 py-3 text-left">Table</th>
              <th className="px-4 py-3 text-left">Winners</th>
              <th className="px-4 py-3 text-left">Published</th>
              <th className="px-4 py-3 text-left">Proof</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {draws.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-mist">
                  No published draws yet.
                </td>
              </tr>
            ) : (
              draws.map((draw) => (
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
                  <td className="px-4 py-3 text-paper">{draw.winnerCount}</td>
                  <td className="px-4 py-3 text-mist">
                    {draw.publishedAt ? formatDateTime(draw.publishedAt) : "—"}
                  </td>
                  <td className="px-4 py-3">
                    <Link className="text-accent hover:underline" href={`/draws/${draw.id}#verify`}>Verify</Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <nav aria-label="Result pages" className="mt-4 flex gap-4 text-sm text-mist">
        <span className="mr-auto">{pagination.total} published draws</span>
        {page > 1 && <Link className="text-accent" href={`/admin/results?page=${page - 1}`}>Previous</Link>}
        {page < pagination.pages && <Link className="text-accent" href={`/admin/results?page=${page + 1}`}>Next</Link>}
      </nav>
    </DashboardShell>
  );
}
