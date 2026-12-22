import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Countdown } from "@/components/ui/countdown";
import { FriendlyDate } from "@/components/ui/friendly-date";
import type { DrawStatus, PublicDraw } from "@/types/table";

export const drawStatusLabels: Record<DrawStatus, { label: string; tone: BadgeTone }> = {
  scheduled: { label: "Scheduled", tone: "gold" },
  locked: { label: "Seats locked", tone: "violet" },
  processing: { label: "Checking result", tone: "violet" },
  published: { label: "Winners posted", tone: "emerald" },
  cancelled: { label: "Cancelled", tone: "rose" },
};

/** Departures-style board. Overdue draws say so instead of showing a stuck clock. */
export function DrawBoard({ draws, now }: { draws: PublicDraw[]; now: number }) {
  return (
    <ol className="overflow-hidden rounded-xl border border-gold/35 bg-[#070b09] shadow-lift">
      {draws.map((draw) => {
        const waiting = draw.status === "scheduled" && Date.parse(draw.scheduledAt) > now;
        const status = drawStatusLabels[draw.status];
        return (
          <li key={draw.id} className="border-b border-gold/15 last:border-0 odd:bg-white/[0.025]">
            <Link href={`/draws/${draw.id}`} className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 px-4 py-3.5 hover:bg-gold/8 sm:grid-cols-[minmax(0,1.6fr)_minmax(0,1.1fr)_auto_1.25rem] sm:px-5">
              <span className="min-w-0">
                <span className="block truncate font-marquee text-xl text-paper group-hover:text-gold-bright">{draw.tableName}</span>
                <span className="text-sm text-mist">{draw.winnerCount} {draw.winnerCount === 1 ? "winner" : "winners"}{draw.isSample ? ", sample draw" : ""}</span>
              </span>
              <span className="text-[0.9375rem] text-mist max-sm:order-3 max-sm:col-span-2"><FriendlyDate value={draw.scheduledAt} /></span>
              {waiting ? (
                <Countdown target={draw.scheduledAt} compact className="flap px-3 py-1.5 text-lg" />
              ) : (
                <Badge tone={draw.status === "scheduled" ? "slate" : status.tone}>{draw.status === "scheduled" ? "Result pending" : status.label}</Badge>
              )}
              <ChevronRight aria-hidden className="hidden size-5 text-gold sm:block" />
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
