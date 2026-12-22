import { ReceiptText } from "lucide-react";
import { TransactionTable } from "@/components/casino/transaction-table";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { dashboardSidebarItems } from "@/features/dashboard/dashboard-sidebar";
import { HistoryFilters, HistoryPages, type HistoryQuery } from "@/features/dashboard/history-nav";
import { memberData, pageNumber } from "@/features/dashboard/member";
import { getMyTransactions } from "@/services/finance";

export const metadata = { title: "Transactions" };
export const dynamic = "force-dynamic";

const path = "/dashboard/transactions";
const filters = { all: "All", internal: "Internal credits", crypto: "Crypto" };

export default async function TransactionsPage({ searchParams }: { searchParams: HistoryQuery }) {
  const query = await searchParams;
  const filter = query.filter && Object.hasOwn(filters, query.filter) ? query.filter : "all";
  const page = pageNumber(query.page);
  const history = await memberData(path, getMyTransactions({ page, kind: filter === "all" ? undefined : filter as "internal" | "crypto" }));
  return (
    <DashboardShell title="Transactions" description="Your immutable ledger history. Amounts show the effect on your available and reserved balances." badge="Ledger" icon={ReceiptText} items={dashboardSidebarItems}>
      <HistoryFilters filters={filters} active={filter} path={path} />
      <TransactionTable items={history.items} />
      <p className="mt-3 text-xs text-mist">{history.pagination.total} committed entries. Corrections appear as separate compensating entries and never overwrite history.</p>
      <HistoryPages path={path} page={page} filter={filter} hasMore={page < history.pagination.pages} />
    </DashboardShell>
  );
}
