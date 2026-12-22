import { ArrowLeft, ArrowRight } from "lucide-react";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";

export type HistoryQuery = Promise<{ filter?: string; page?: string }>;

export function HistoryFilters({ filters, active, path }: {
  filters: Record<string, string>; active: string; path: string;
}) {
  return (
    <nav className="mb-5 flex flex-wrap gap-2" aria-label="Filter history">
      {Object.entries(filters).map(([key, label]) => (
        <Link key={key} href={`${path}?filter=${key}`} aria-current={active === key ? "page" : undefined}
          className="rounded-xl border border-line bg-ink-2 px-3 py-2.5 text-sm font-medium text-mist hover:text-paper aria-[current=page]:border-accent/30 aria-[current=page]:bg-accent/10 aria-[current=page]:text-accent">
          {label}
        </Link>
      ))}
    </nav>
  );
}

export function HistoryPages({ page, hasMore, path, filter }: {
  page: number; hasMore: boolean; path: string; filter?: string;
}) {
  if (page === 1 && !hasMore) return null;
  const url = (n: number) => `${path}?page=${n}${filter ? `&filter=${encodeURIComponent(filter)}` : ""}`;
  return (
    <nav aria-label="Pages" className="mt-5 flex flex-wrap items-center justify-center gap-3 text-sm text-mist">
      {page > 1 && <ButtonLink size="sm" variant="secondary" href={url(page - 1)}><ArrowLeft size={14} /> Back</ButtonLink>}
      Page {page}
      {hasMore && <ButtonLink size="sm" variant="secondary" href={url(page + 1)}>Next <ArrowRight size={14} /></ButtonLink>}
    </nav>
  );
}
