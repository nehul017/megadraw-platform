import { Trophy } from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { EmptyState } from "@/components/ui/empty-state";
import { dashboardSidebarItems } from "@/features/dashboard/dashboard-sidebar";
import { HistoryFilters, HistoryPages, type HistoryQuery } from "@/features/dashboard/history-nav";
import { memberData, pageNumber } from "@/features/dashboard/member";
import { ResultsList } from "@/features/dashboard/member-lists";
import { getMyResults } from "@/services/me";
import Link from "next/link";
import { formatDateTime } from "@/lib/format";
import { getMyAllocations } from "@/services/finance";
import { credits } from "@/types/finance";

export const metadata = { title: "My results" };
const path = "/dashboard/results";
const filters = { all: "All results", wins: "Wins", other: "Not selected" };

export default async function ResultsPage({ searchParams }: { searchParams: HistoryQuery }) {
  const [query, items, allocations] = await Promise.all([
    searchParams, memberData(path, getMyResults()), getMyAllocations().catch(() => []),
  ]);
  const filter = query.filter && Object.hasOwn(filters, query.filter) ? query.filter : "all";
  const filtered = items.filter(({ placement }) => filter === "all" || (filter === "wins") === (placement !== null));
  const page = Math.min(pageNumber(query.page), Math.ceil(filtered.length / 20) || 1);
  return (
    <DashboardShell title="My results" badge="Draw history" icon={Trophy} items={dashboardSidebarItems}
      description="Every published draw you entered. Open a draw to check the winners and verify the result.">
      {allocations.length > 0 && (
        <section className="casino-panel mb-6 rounded-2xl p-5" aria-labelledby="prizes">
          <h2 id="prizes" className="type-label text-gold">Demo prizes credited</h2>
          <ul className="mt-3 divide-y divide-line-soft">
            {allocations.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                <span>
                  <Link href={`/draws/${a.drawId}`} className="font-semibold hover:text-accent">{a.tier}</Link>
                  <span className="block text-xs text-mist">Winner {a.winnerNumber} · {a.sharePercent}% of the distributable pool · {formatDateTime(a.createdAt)}</span>
                </span>
                <span className="type-money text-gold">+{credits(a.amount)} demo credits</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-mist">Credited to your internal demo wallet by the server settlement. Demo credits cannot be withdrawn.</p>
        </section>
      )}
      <HistoryFilters filters={filters} active={filter} path={path} />
      {filtered.length ? (
        <section className="rounded-xl border border-line bg-surface px-4 sm:px-6">
          <ResultsList items={filtered.slice((page - 1) * 20, page * 20)} />
        </section>
      ) : <EmptyState icon={Trophy} title={items.length ? "No matching results" : "No published results yet"} />}
      <HistoryPages page={page} hasMore={filtered.length > page * 20} path={path} filter={filter} />
    </DashboardShell>
  );
}
