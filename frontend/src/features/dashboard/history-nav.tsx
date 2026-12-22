import { ArrowLeft, ArrowRight } from "lucide-react";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";

export type HistoryQuery = Promise<{ filter?: string; page?: string }>;

export function HistoryFilters({ filters, active, path }: {
  filters: Record<string, string>; active: string; path: string;
}) {
  return (
    <nav className="no-scrollbar -mx-1 mb-5 flex gap-2 overflow-x-auto p-1" aria-label="Filter history">
      {Object.entries(filters).map(([key, label]) => (
        <Link key={key} href={`${path}?filter=${key}`} aria-current={active === key ? "page" : undefined}
          className="flex min-h-11 shrink-0 items-center rounded-full border border-gold/30 bg-black/40 px-5 font-bold text-paper transition hover:border-gold-bright aria-[current=page]:border-transparent aria-[current=page]:bg-[linear-gradient(180deg,#fbe6ae,#e0b65f_38%,#b98a37)] aria-[current=page]:text-[#241503]">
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
    <nav aria-label="Pages" className="mt-5 flex flex-wrap items-center justify-center gap-3 text-mist">
      {page > 1 && <ButtonLink variant="outline" href={url(page - 1)}><ArrowLeft size={14} /> Back</ButtonLink>}
      Page {page}
      {hasMore && <ButtonLink variant="outline" href={url(page + 1)}>Next <ArrowRight size={14} /></ButtonLink>}
    </nav>
  );
}
