import Link from "next/link";
import { NumberBall } from "@/components/casino/number-ball";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/cn";
import type { PublicWinner } from "@/types/table";

/** Published placements only. Entries stay anonymous, exactly as the API returns them. */
export function WinnersWall({ winners, className }: { winners: PublicWinner[]; className?: string }) {
  const ordered = [...winners].sort((a, b) =>
    Date.parse(b.publishedAt) - Date.parse(a.publishedAt) || (a.placement ?? 0) - (b.placement ?? 0));
  return (
    <ul className={cn("grid gap-3 sm:grid-cols-2 xl:grid-cols-4", className)}>
      {ordered.map((winner) => (
        <li key={winner.id}>
          <Link href={winner.drawId ? `/draws/${winner.drawId}` : "/draws#history"}
            className="room-felt group flex h-full items-center gap-4 rounded-xl border border-gold/25 p-4 transition hover:-translate-y-1 hover:border-gold-bright">
            <NumberBall placement={winner.placement ?? 1} size={56} className="transition-transform duration-500 group-hover:rotate-[24deg]" />
            <span className="min-w-0">
              <span className="block truncate font-extrabold">{winner.displayName}</span>
              <span className="block truncate text-[0.9375rem] text-paper/80">{winner.tableName}</span>
              <span className="block text-sm text-paper/65">{formatDate(winner.publishedAt)}{winner.isSample ? ", sample" : ""}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
