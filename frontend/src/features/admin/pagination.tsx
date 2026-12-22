import { ChevronLeft, ChevronRight } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import type { AdminUsersPage } from "@/types/admin";

export type SearchParams = Record<string, string | string[] | undefined>;

export function readParam(value: SearchParams[string], limit = 120) {
  return typeof value === "string" ? value.trim().slice(0, limit) : "";
}

export function pageNumber(value: SearchParams[string]) {
  const n = Number(readParam(value));
  return Number.isInteger(n) && n > 0 && n <= 1_000_000 ? n : 1;
}

export function AdminPagination({
  pagination,
  path,
  filters,
  pageKey = "page",
  label = "Pagination",
  anchor,
}: {
  pagination: AdminUsersPage["pagination"];
  path: string;
  filters: Record<string, string | undefined>;
  pageKey?: string;
  label?: string;
  anchor?: string;
}) {
  const { page, pages, total } = pagination;
  function href(next: number) {
    const query = new URLSearchParams({ [pageKey]: String(next) });
    for (const [key, value] of Object.entries(filters)) {
      if (value) query.set(key, value);
    }
    return `${path}?${query}${anchor ? `#${anchor}` : ""}`;
  }
  return (
    <nav aria-label={label} className="mt-4 flex flex-wrap items-center gap-2">
      <span className="mr-auto text-[0.8125rem] text-mist">
        {total.toLocaleString()} total, page {page} of {Math.max(1, pages)}
      </span>
      {page > 1 && (
        <ButtonLink
          variant="secondary"
          size="sm"
          href={href(Math.max(1, Math.min(page - 1, pages)))}
        >
          <ChevronLeft className="size-4" /> Previous
        </ButtonLink>
      )}
      {page < pages && (
        <ButtonLink variant="secondary" size="sm" href={href(page + 1)}>
          Next <ChevronRight className="size-4" />
        </ButtonLink>
      )}
    </nav>
  );
}
