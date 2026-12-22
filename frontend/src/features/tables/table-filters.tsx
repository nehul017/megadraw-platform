import { Search, SlidersHorizontal, X } from "lucide-react";
import Link from "next/link";
import { Button, ButtonLink } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import type { Pagination } from "@/types/table";

export type TableQuery = Record<string, string | string[] | undefined>;

const statuses = ["upcoming", "open", "almost_full", "full", "closed", "drawing", "completed"];
const sorts = { soonest: "Draw soonest", newest: "Newest first", capacity: "Largest first" };
const sizes = { small: "2–50 seats", medium: "51–100 seats", large: "101+ seats" };
const publicStatusLabels: Record<string, string> = {
  upcoming: "Opening soon", open: "Open to join", almost_full: "Almost full", full: "Full",
  closed: "Joining closed", drawing: "Drawing now", completed: "Finished",
};

export function readFilters(params: TableQuery, admin = false) {
  const values = admin ? ["draft", ...statuses, "cancelled"] : statuses;
  const { q, status, sort, size, page } = params;
  const query = {
    q: typeof q === "string" ? q.trim().slice(0, 120) : "",
    status: typeof status === "string" && values.includes(status) ? status : "",
    sort: typeof sort === "string" && Object.hasOwn(sorts, sort) ? sort : admin ? "newest" : "soonest",
    size: !admin && typeof size === "string" && Object.hasOwn(sizes, size) ? size : "",
    featured: !admin && params.featured === "true" ? "true" : "",
    available: !admin && params.available === "true" ? "true" : "",
  };
  const options = {
    page: typeof page === "string" && /^[1-9]\d{0,5}$/.test(page) ? Number(page) : 1,
    search: query.q, status: query.status, sort: query.sort, pageSize: 12,
    ...(!admin && {
      featured: query.featured ? true : undefined,
      available: query.available ? true : undefined,
      minCapacity: query.size === "large" ? 101 : query.size === "medium" ? 51 : undefined,
      maxCapacity: query.size === "small" ? 50 : query.size === "medium" ? 100 : undefined,
    }),
  };
  return { values, query, options, path: admin ? "/admin/tables" : "/tables" };
}

export const filterStyle = "h-11 min-w-0 rounded-lg border border-line bg-ink-2 px-3 text-[0.9375rem] text-paper";

type Filters = ReturnType<typeof readFilters>;

/** Staff filter bar. */
export function TableFilters({ values, query, path }: Filters) {
  return (
    <form action={path} key={JSON.stringify(query)} className="mb-5 flex flex-wrap items-center gap-2.5">
      <label className="relative min-w-0 basis-full sm:flex-1 sm:basis-52">
        <Search aria-hidden className="absolute top-3.5 left-3 size-4 text-mist" />
        <input aria-label="Search tables" type="search" name="q" maxLength={120} defaultValue={query.q} placeholder="Search tables" className={cn(filterStyle, "w-full pl-10")} />
      </label>
      <select name="status" aria-label="Table status" defaultValue={query.status} className={cn(filterStyle, "grow")}>
        <option value="">All statuses</option>
        {values.map((status) => <option key={status} value={status}>{status[0].toUpperCase() + status.slice(1).replace("_", " ")}</option>)}
      </select>
      <select name="sort" aria-label="Sort tables" defaultValue={query.sort} className={cn(filterStyle, "grow")}>
        {Object.entries(sorts).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select>
      <Button type="submit">Apply</Button>
      <Link href={path} className="p-2 text-[0.9375rem] text-mist hover:text-paper">Reset</Link>
    </form>
  );
}

function filterHref(path: string, query: Record<string, string>, change: Record<string, string>) {
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries({ ...query, ...change })) if (value) params.set(name, value);
  const text = params.toString();
  return text ? `${path}?${text}` : path;
}

/** Player filters: one-tap choices first, detailed ones tucked behind a drawer. */
export function FloorFilters({ query, path }: Filters) {
  const quick: { label: string; active: boolean; change: Record<string, string> }[] = [
    { label: "All tables", active: !query.available && !query.featured && !query.status, change: { available: "", featured: "", status: "" } },
    { label: "Open seats now", active: Boolean(query.available), change: { available: query.available ? "" : "true", status: "" } },
    { label: "Featured", active: Boolean(query.featured), change: { featured: query.featured ? "" : "true" } },
    { label: "Opening soon", active: query.status === "upcoming", change: { status: query.status === "upcoming" ? "" : "upcoming", available: "" } },
    { label: "Finished", active: query.status === "completed", change: { status: query.status === "completed" ? "" : "completed", available: "" } },
  ];
  const detailed = Boolean(query.size) || query.sort !== "soonest" || (Boolean(query.status) && !["upcoming", "completed"].includes(query.status));
  const control = "h-12 w-full min-w-0 rounded-lg border border-line bg-black/50 px-3.5 text-base text-paper hover:border-gold/50";
  return (
    <div className="casino-panel mb-6 rounded-xl p-3 sm:p-4">
      <nav aria-label="Quick table filters" className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto p-1">
        {quick.map((item) => (
          <Link key={item.label} href={filterHref(path, query, item.change)} aria-current={item.active ? "true" : undefined}
            className={cn("flex min-h-11 shrink-0 items-center gap-2 rounded-full px-5 font-bold transition",
              item.active ? "brass" : "border border-gold/30 bg-black/40 text-paper hover:border-gold-bright")}>
            {item.label}
          </Link>
        ))}
      </nav>
      <form action={path} key={JSON.stringify(query)} className="mt-3">
        {query.available && <input type="hidden" name="available" value="true" />}
        {query.featured && <input type="hidden" name="featured" value="true" />}
        <div className="flex gap-2">
          <label className="relative min-w-0 flex-1">
            <Search aria-hidden className="absolute top-3.5 left-3.5 size-5 text-gold" />
            <input aria-label="Search tables" type="search" name="q" maxLength={120} defaultValue={query.q} placeholder="Find a table by name" className={cn(control, "pl-11")} />
          </label>
          <Button type="submit" variant="gold" size="lg" className="max-sm:px-4">Search</Button>
        </div>
        <details open={detailed} className="group mt-2">
          <summary className="inline-flex min-h-11 list-none items-center gap-2 px-1 font-semibold text-gold-bright [&::-webkit-details-marker]:hidden">
            <SlidersHorizontal className="size-4.5" aria-hidden /> More filters
          </summary>
          <div className="grid items-end gap-3 pt-1 sm:grid-cols-3">
            <label className="text-sm font-semibold text-mist">Status
              <select name="status" aria-label="Table status" defaultValue={query.status} className={cn(control, "mt-1.5")}>
                <option value="">Any status</option>
                {statuses.map((status) => <option key={status} value={status}>{publicStatusLabels[status]}</option>)}
              </select>
            </label>
            <label className="text-sm font-semibold text-mist">Table size
              <select name="size" aria-label="Capacity" defaultValue={query.size} className={cn(control, "mt-1.5")}>
                <option value="">Any size</option>
                {Object.entries(sizes).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
            <label className="text-sm font-semibold text-mist">Order
              <select name="sort" aria-label="Sort tables" defaultValue={query.sort} className={cn(control, "mt-1.5")}>
                {Object.entries(sorts).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
          </div>
        </details>
        {(query.q || detailed) && <Link href={path} className="mt-1 inline-flex min-h-11 items-center gap-1.5 px-1 font-semibold text-mist hover:text-paper"><X className="size-4" aria-hidden /> Clear all filters</Link>}
      </form>
    </div>
  );
}

export function TablePagination({ path, pagination, query }: {
  path: string; pagination: Pagination; query: Record<string, string>;
}) {
  const { pages, page } = pagination;
  if (pages < 2 && page === 1) return null;
  const href = (target: number) => filterHref(path, query, { page: String(target) });
  return (
    <nav aria-label="Pagination" className="mt-8 flex flex-wrap items-center justify-center gap-4">
      {page > 1 && <ButtonLink variant="outline" href={href(Math.max(1, Math.min(pages, page - 1)))}>Previous</ButtonLink>}
      {page <= pages && <span className="text-mist">Page {page} of {pages}</span>}
      {page < pages && <ButtonLink variant="outline" href={href(page + 1)}>Next</ButtonLink>}
    </nav>
  );
}
