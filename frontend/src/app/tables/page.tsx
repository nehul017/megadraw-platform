import { Table2 } from "lucide-react";
import { DigitalChip } from "@/components/casino/digital-chip";
import { Eyebrow } from "@/components/home/section-heading";
import { TableCard } from "@/components/tables/table-card";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { readFilters, TableFilters, TablePagination, type TableQuery } from "@/features/tables/table-filters";
import { getTables } from "@/services/tables";

export const metadata = { title: "Play tables" };
export const dynamic = "force-dynamic";

export default async function TablesPage({ searchParams }: { searchParams: Promise<TableQuery> }) {
  const filters = readFilters(await searchParams);
  const data = await getTables(filters.options).catch(() => null);
  return (
    <main className="home-wrap py-10 sm:py-14">
      <header className="relative overflow-hidden rounded-[2rem] border-2 border-gold/30 velvet-panel px-6 py-9 sm:px-10 sm:py-12">
        <div aria-hidden className="marquee-lights absolute inset-x-0 top-0 opacity-70" />
        <div aria-hidden className="pointer-events-none absolute top-1/2 -right-6 hidden -translate-y-1/2 sm:block">
          <span className="chip-float block" style={{ "--chip-rot": "-14deg" } as React.CSSProperties}>
            <DigitalChip size={150} tone="gold" value="PLAY" />
          </span>
        </div>
        <Eyebrow>Play tables</Eyebrow>
        <h1 className="type-section mt-4 max-w-2xl">Pick your <span className="gold-text">table</span></h1>
        <p className="mt-3 max-w-xl text-lg text-[#d4ece1] sm:text-xl">
          Check the entry fee, see how many players have joined, then press Join Table. You play with demo credits, not real money.
        </p>
      </header>
      <div className="mt-8">
        <TableFilters {...filters} />
      </div>
      {!data ? (
        <EmptyState icon={Table2} title="Tables are taking a break" description="Please try again in a moment."
          action={<ButtonLink href="/tables" variant="gold">Try again</ButtonLink>} />
      ) : (
        <>
          {data.items.length ? (
            <>
              <p className="mb-5 border-t border-gold/15 pt-5 text-lg font-bold text-mist">
                {data.pagination.total} {data.pagination.total === 1 ? "table" : "tables"} to choose from
              </p>
              <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
                {data.items.map((table) => <TableCard key={table.id} table={table} />)}
              </div>
            </>
          ) : (
            <EmptyState icon={Table2} title="No tables match" description="Try a different choice above, or reset to see every table."
              action={<ButtonLink href="/tables" variant="gold">Show all tables</ButtonLink>} />
          )}
          <TablePagination {...filters} pagination={data.pagination} />
        </>
      )}
    </main>
  );
}
