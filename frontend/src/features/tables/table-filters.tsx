import { Search } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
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

export const filterStyle = "h-11 min-w-0 rounded-xl border border-line bg-ink-2 px-3 text-sm text-paper";

const publicFilterStyle = "h-13 min-w-0 rounded-2xl border-2 border-gold/25 bg-black/40 px-4 text-base font-semibold text-paper";

export function TableFilters({ values, query, path }: ReturnType<typeof readFilters>) {
  const publicView = path === "/tables";
  const style = publicView ? publicFilterStyle : filterStyle;
  return (
    <form action={path} key={JSON.stringify(query)} className="mb-6 flex flex-wrap items-center gap-3">
      <label className="relative min-w-0 basis-full sm:flex-1 sm:basis-52">
        <Search aria-hidden className={publicView ? "absolute top-4 left-4 size-5 text-gold" : "absolute top-3.5 left-3 size-4 text-mist"} />
        <input aria-label="Search tables" type="search" name="q" maxLength={120} defaultValue={query.q}
          placeholder="Search tables" className={`${style} w-full ${publicView ? "pl-12" : "pl-10"}`} />
      </label>
      <select name="status" aria-label="Table status" defaultValue={query.status} className={`${style} grow`}>
        <option value="">{publicView ? "All tables" : "All statuses"}</option>
        {values.map((status) => <option key={status} value={status}>{publicView ? publicStatusLabels[status] : status[0].toUpperCase() + status.slice(1).replace("_", " ")}</option>)}
      </select>
      {publicView && (
        <select name="size" aria-label="Capacity" defaultValue={query.size} className={`${style} grow`}>
          <option value="">Any size</option>
          {Object.entries(sizes).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      )}
      <select name="sort" aria-label="Sort tables" defaultValue={query.sort} className={`${style} grow`}>
        {Object.entries(sorts).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select>
      <Button type="submit" variant={publicView ? "gold" : "primary"} size={publicView ? "lg" : "md"}>{publicView ? "Show Tables" : "Apply"}</Button>
      <Link href={path} className={publicView ? "p-2 text-base font-bold text-gold hover:text-gold-bright" : "p-2 text-sm text-mist hover:text-paper"}>Reset</Link>
      {publicView && (
        <div className="flex w-full flex-wrap gap-3 text-base font-bold text-paper">
          <label className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-full border border-gold/25 bg-black/30 px-4 has-[:checked]:border-gold has-[:checked]:bg-gold/15">
            <input name="available" type="checkbox" value="true" defaultChecked={!!query.available} className="size-4 accent-[#f2c75a]" />
            Open seats now
          </label>
          <label className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-full border border-gold/25 bg-black/30 px-4 has-[:checked]:border-gold has-[:checked]:bg-gold/15">
            <input name="featured" type="checkbox" value="true" defaultChecked={!!query.featured} className="size-4 accent-[#f2c75a]" />
            Featured
          </label>
        </div>
      )}
    </form>
  );
}

export function TablePagination({ path, pagination, query }: {
  path: string; pagination: Pagination; query: Record<string, string>;
}) {
  const { pages, page } = pagination;
  if (pages < 2 && page === 1) return null;
  function href(target: number) {
    const params = new URLSearchParams();
    for (const [name, value] of Object.entries(query)) if (value) params.set(name, value);
    params.set("page", String(target));
    return `${path}?${params}`;
  }
  return (
    <nav aria-label="Pagination" className="mt-6 flex flex-wrap items-center justify-center gap-5 text-sm text-accent">
      {page > 1 && <Link href={href(Math.max(1, Math.min(pages, page - 1)))}>← Previous</Link>}
      {page <= pages && <span className="text-mist">Page {page} of {pages}</span>}
      {page < pages && <Link href={href(page + 1)}>Next →</Link>}
    </nav>
  );
}
