import { ArrowRight, ShieldCheck, Trophy } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/format";
import type { PublicDraw, PublicWinner } from "@/types/table";
import { DigitalChip } from "./digital-chip";

export function DrawResultCard({ draw, winners, tableName }: { draw: PublicDraw; winners: PublicWinner[]; tableName?: string }) {
  const top = [...winners].sort((a, b) => (a.placement ?? 0) - (b.placement ?? 0)).slice(0, 3);
  return (
    <article className="casino-panel group relative overflow-hidden rounded-2xl p-5 transition hover:border-gold/40">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="type-label text-gold">{tableName ?? draw.tableName ?? "Draw"}</p>
          <h3 className="mt-1 truncate font-mono text-sm text-paper">{draw.identifier}</h3>
        </div>
        <Badge tone="emerald"><ShieldCheck className="size-3" />Verified</Badge>
      </div>
      <ol className="mt-4 space-y-2">
        {top.map((w, i) => (
          <li key={w.id} className="flex items-center gap-2 text-sm">
            <DigitalChip size={22} tone={i === 0 ? "gold" : i === 1 ? "cyan" : "violet"} value={String(w.placement ?? i + 1)} />
            <span className="truncate">{w.displayName}</span>
          </li>
        ))}
        {!top.length && <li className="text-sm text-mist">No placements.</li>}
      </ol>
      <div className="mt-4 flex items-center justify-between text-xs text-mist">
        <span className="flex items-center gap-1"><Trophy className="size-3.5 text-gold" />{draw.winnerCount} winners · {draw.publishedAt ? formatDateTime(draw.publishedAt) : "Pending"}</span>
        <Link href={`/draws/${draw.id}`} className="flex items-center gap-1 text-accent after:absolute after:inset-0">
          Verify <ArrowRight className="size-3.5 transition group-hover:translate-x-0.5" />
        </Link>
      </div>
    </article>
  );
}
