import { CalendarClock, Crown, Flame, Trophy, Users } from "lucide-react";
import Image from "next/image";
import { StatusBadge } from "@/components/tables/status-badge";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { FriendlyDate } from "@/components/ui/friendly-date";
import { cn } from "@/lib/cn";
import { credits, type TableCategory } from "@/types/finance";
import type { PublicTable } from "@/types/table";
import { CasinoTableFallback } from "./casino-table-fallback";
import { DigitalChip } from "./digital-chip";
import { visibleSeatCount, type SeatView } from "./seats";

const fillColors = ["emerald", "violet", "gold", "sky", "slate"];

const categoryLabels: Record<TableCategory, string> = {
  classic: "Classic Table",
  high_roller: "High Roller",
  vip: "VIP Table",
  community: "Community Table",
  special: "Special Event",
};

function previewSeats(table: PublicTable): SeatView[] {
  const count = visibleSeatCount(table.maxParticipants, true);
  const filled = Math.round((Math.min(table.currentParticipants, table.maxParticipants) / Math.max(1, table.maxParticipants)) * count);
  return Array.from({ length: count }, (_, i) => ({
    seatNumber: i + 1,
    occupied: i < filled,
    avatarColor: fillColors[i % fillColors.length],
  }));
}

function action(table: PublicTable, example: boolean) {
  if (example) return { label: "See All Tables", href: "/tables", variant: "gold" as const };
  const href = `/tables/${table.slug}`;
  const full = table.status === "full" || table.currentParticipants >= table.maxParticipants;
  switch (table.status) {
    case "open":
    case "almost_full":
      return full || !table.registrationOpen
        ? { label: "View Table", href, variant: "goldOutline" as const }
        : { label: "Join Table", href, variant: "gold" as const };
    case "closed":
    case "drawing":
      return { label: "Watch the Draw", href, variant: "emerald" as const };
    case "completed":
      return { label: "See Results", href, variant: "goldOutline" as const };
    default:
      return { label: "View Table", href, variant: "goldOutline" as const };
  }
}

function Tile({ icon, label, value, highlight }: { icon?: React.ReactNode; label: string; value: React.ReactNode; highlight?: boolean }) {
  return (
    <div className="info-tile px-3 py-2.5">
      <dt className="flex items-center gap-1.5 text-xs font-bold text-mist">{icon}{label}</dt>
      <dd className={cn("mt-0.5 text-base font-extrabold tabular-nums", highlight ? "text-gold-bright" : "text-paper")}>{value}</dd>
    </div>
  );
}

export function CasinoTableCard({ table, example = false }: { table: PublicTable; example?: boolean }) {
  const economy = table.economy?.enabled ? table.economy : null;
  const fee = economy && Number(economy.joiningFee) > 0 ? economy.joiningFee : null;
  const bidding = economy?.bidding.enabled ? economy.bidding : null;
  const seatsLeft = Math.max(0, table.maxParticipants - table.currentParticipants);
  const filled = Math.min(100, (table.currentParticipants / Math.max(1, table.maxParticipants)) * 100);
  const hot = !example && table.registrationOpen && seatsLeft > 0 && filled >= 70;
  const cta = action(table, example);

  return (
    <article className="game-card group relative flex h-full flex-col overflow-hidden rounded-[1.75rem] hover:-translate-y-1.5">
      <div aria-hidden className="relative aspect-[16/10] overflow-hidden border-b-2 border-gold/25 bg-[radial-gradient(ellipse_at_50%_55%,rgb(8_124_84/35%),transparent_70%),linear-gradient(180deg,#0c1d16,#07110d)]">
        {table.imageUrl ? (
          <Image src={table.imageUrl} alt="" fill unoptimized referrerPolicy="no-referrer" className="object-cover transition-transform duration-700 group-hover:scale-[1.05]" />
        ) : (
          <CasinoTableFallback
            shape={table.shape ?? "oval"}
            theme={table.theme ?? "emerald"}
            seats={previewSeats(table)}
            info={{ name: table.name, status: table.status, participantCount: table.currentParticipants, capacity: table.maxParticipants }}
            compact
            showPlaque={false}
            className="transition-transform duration-700 group-hover:scale-[1.06]"
          />
        )}
        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#0a1d16] to-transparent" />
        <div className="absolute top-3 left-3 rounded-full bg-ink/85 backdrop-blur"><StatusBadge status={table.status} /></div>
        <div className="absolute top-3 right-3 flex flex-col items-end gap-1.5">
          {table.category === "vip" && <Badge tone="violet"><Crown className="size-3.5" aria-hidden /> VIP</Badge>}
          {hot && <Badge tone="rose"><Flame className="size-3.5" aria-hidden /> Filling fast</Badge>}
          {example ? <Badge tone="gold">Example</Badge> : table.isSample ? <Badge tone="slate">Sample</Badge> : null}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <p className="text-sm font-bold text-gold">{categoryLabels[table.category ?? "classic"]}</p>
        <h3 className="mt-1 text-2xl leading-tight font-semibold text-paper sm:text-[1.7rem]">{table.name}</h3>

        <div className="mt-4 flex items-center gap-3 rounded-2xl border-2 border-gold/35 bg-[linear-gradient(135deg,rgb(217_180_106/18%),rgb(217_180_106/4%))] p-3">
          <DigitalChip size={46} tone={fee ? "gold" : "emerald"} value={fee ? undefined : "0"} />
          <div className="min-w-0">
            <p className="text-sm font-bold text-gold-bright/90">Entry Fee</p>
            <p className="font-display text-xl leading-tight font-semibold text-paper sm:text-2xl">
              {fee ? <>{credits(fee)} <span className="text-base font-medium text-mist">Demo Credits</span></> : "Free to join"}
            </p>
          </div>
        </div>

        <div className="mt-4">
          <div className="mb-2 flex items-center justify-between gap-2 text-base">
            <span className="flex items-center gap-2 font-bold text-paper"><Users className="size-5 text-gold" aria-hidden /> Players</span>
            <span className="font-extrabold tabular-nums">
              {table.currentParticipants.toLocaleString("en-GB")} <span className="text-mist">/ {table.maxParticipants.toLocaleString("en-GB")}</span>
            </span>
          </div>
          <div className="h-3 overflow-hidden rounded-full bg-black/40 ring-1 ring-gold/15">
            <div className="h-full rounded-full bg-[linear-gradient(90deg,#14c487,#f2c75a)]" style={{ width: `${filled}%` }} />
          </div>
          <p className="mt-1.5 text-sm text-mist">
            {seatsLeft > 0 ? `${seatsLeft.toLocaleString("en-GB")} ${seatsLeft === 1 ? "seat" : "seats"} left` : "All seats taken"}
          </p>
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-2">
          <Tile icon={<Trophy className="size-3.5 text-gold" aria-hidden />} label="Winners" value={table.winnerCount.toLocaleString("en-GB")} highlight />
          <Tile icon={<CalendarClock className="size-3.5 text-gold" aria-hidden />} label="Draw"
            value={example || !table.drawScheduledAt ? "To be announced" : <FriendlyDate value={table.drawScheduledAt} className="text-[0.95rem]" />} />
          <Tile label="Minimum Bid" value={bidding ? credits(bidding.minBid) : "No bids"} />
          <Tile label="Maximum Bid" value={bidding ? credits(bidding.maxBid) : "No bids"} />
        </dl>

        <div className="min-h-5 flex-1" />
        <ButtonLink href={cta.href} variant={cta.variant} size="2xl" className={cn("btn-shine mt-2 w-full", cta.variant === "gold" && "glow-pulse")}>
          {cta.label}
        </ButtonLink>
      </div>
    </article>
  );
}
