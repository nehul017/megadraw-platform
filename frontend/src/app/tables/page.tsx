import { Clover } from "lucide-react";
import { TableCard } from "@/components/tables/table-card";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { FloorFilters, readFilters, TablePagination, type TableQuery } from "@/features/tables/table-filters";
import { getTables } from "@/services/tables";

export const metadata = { title: "Play tables" };
export const dynamic = "force-dynamic";

export default async function TablesPage({ searchParams }: { searchParams: Promise<TableQuery> }) {
  const filters = readFilters(await searchParams);
  const data = await getTables(filters.options).catch(() => null);
  return (
    <main className="wrap pt-7 lg:pt-9">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
        <div>
          <h1 className="type-page">Pick your table</h1>
          <p className="mt-2 max-w-2xl text-lg text-mist">Check the fee and the seats, then sit down. You play with demo credits, not real money.</p>
        </div>
        {data && <p className="text-lg font-bold text-gold-bright">{data.pagination.total} {data.pagination.total === 1 ? "table" : "tables"} on the floor</p>}
      </header>
      <FloorFilters {...filters} />
      {!data ? (
        <EmptyState icon={Clover} title="Tables are taking a break" description="Please try again in a moment."
          action={<ButtonLink href="/tables" variant="gold">Try again</ButtonLink>} />
      ) : (
        <>
          {data.items.length ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {data.items.map((table) => <TableCard key={table.id} table={table} />)}
            </div>
          ) : (
            <EmptyState icon={Clover} title="No tables match" description="Try a different choice above, or see every table."
              action={<ButtonLink href="/tables" variant="gold">Show all tables</ButtonLink>} />
          )}
          <TablePagination {...filters} pagination={data.pagination} />
        </>
      )}
    </main>
  );
}
