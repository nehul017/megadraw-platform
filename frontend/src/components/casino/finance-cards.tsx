import { Bitcoin, Coins, Info, Lock, ShieldCheck, Trophy } from "lucide-react";
import Image from "next/image";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/cn";
import { previewAllocation } from "@/lib/payout";
import { assetAmount, credits, type CryptoAssetInfo, type EconomyStats, type TableEconomy, type WalletAccount } from "@/types/finance";
import { DigitalChip } from "./digital-chip";

function Panel({ children, className, tone = "default" }: { children: ReactNode; className?: string; tone?: "default" | "gold" | "felt" }) {
  return (
    <section
      className={cn(
        "casino-panel rounded-xl p-5 sm:p-6",
        tone === "gold" && "room-felt border-gold/45",
        tone === "felt" && "border-felt/60 room-felt",
        className,
      )}
    >
      {children}
    </section>
  );
}

export function WalletBalanceCard({
  account,
  asset,
  title,
  footer,
  className,
}: {
  account: WalletAccount;
  asset?: CryptoAssetInfo;
  title?: string;
  footer?: ReactNode;
  className?: string;
}) {
  const isCrypto = account.kind === "crypto";
  const symbol = asset?.symbol ?? account.asset;
  const format = (value: string) => (isCrypto ? assetAmount(value, symbol) : credits(value));
  return (
    <section className={cn("relative isolate overflow-hidden rounded-xl p-5 sm:p-6", isCrypto ? "casino-panel" : "border border-gold/60 bg-black shadow-lift", className)}>
      {!isCrypto && (
        <div aria-hidden className="absolute inset-0 -z-10">
          <Image src="/art/rooms/vault.webp" alt="" fill loading="eager" sizes="(min-width: 1280px) 50vw, 100vw" className="object-cover object-right" />
          <div className="absolute inset-0 bg-[linear-gradient(90deg,rgb(5_8_6/94%)_25%,rgb(5_8_6/45%)_75%,transparent)]" />
        </div>
      )}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          {isCrypto && <span className="grid size-11 place-items-center rounded-lg bg-accent-2/20 text-[#c4b1ff]"><Bitcoin className="size-5" aria-hidden /></span>}
          <div>
            <h2 className="type-section">{title ?? (isCrypto ? `${symbol} balance` : "Demo Credits")}</h2>
            <p className="text-paper/75">{isCrypto ? asset?.name ?? symbol : "Play money with no cash value"}</p>
          </div>
        </div>
        {isCrypto && <Badge tone="violet">Kept separate</Badge>}
      </div>
      <p className={cn("mt-6 leading-none font-extrabold tracking-tight wrap-anywhere text-gold-bright", isCrypto ? "text-3xl" : "text-5xl sm:text-6xl")} data-testid={`balance-${account.kind}-${account.asset}`}>
        {format(account.available)}
      </p>
      <p className="mt-2 font-semibold">Ready to play</p>
      <p className="mt-4 flex w-fit items-center gap-2 rounded-lg border border-gold/30 bg-black/60 px-3.5 py-2.5">
        <Lock className="size-4 text-gold" aria-hidden /><span className="text-paper/80">Held for your tables</span>
        <strong>{format(account.reserved)}</strong>
      </p>
      {footer ? <div className="mt-5">{footer}</div> : null}
    </section>
  );
}

export function JoiningFeeCard({ economy, className }: { economy: TableEconomy; className?: string }) {
  const free = Number(economy.joiningFee) === 0;
  return (
    <Panel className={className}>
      <div className="flex items-center justify-between">
        <h2 className="type-section">Entry fee</h2>
        <DigitalChip tone={free ? "emerald" : "gold"} size={40} />
      </div>
      <p className="font-display mt-3 text-4xl font-semibold text-gold-bright">{free ? "Free" : credits(economy.joiningFee)}</p>
      <p className="mt-1 text-sm text-mist">{free ? "It costs nothing to join this table." : "Demo credits. Held when you join, and given back if you leave before joining closes."}</p>
      {economy.bidding.enabled && (
        <dl className="mt-4 grid grid-cols-3 gap-2 text-center text-sm">
          {([
            ["Minimum bid", economy.bidding.minBid],
            ["Maximum bid", economy.bidding.maxBid],
            ["Bid steps", economy.bidding.increment],
          ] as const).map(([label, value]) => (
            <div key={label} className="rounded-lg border border-line-soft bg-ink-2/60 py-2">
              <dt className="text-mist">{label}</dt>
              <dd className="mt-0.5 font-semibold tabular-nums">{credits(value)}</dd>
            </div>
          ))}
        </dl>
      )}
      {economy.bidding.enabled && (
        <p className="mt-3 flex gap-1.5 text-sm text-mist">
          <Info className="mt-0.5 size-4 shrink-0" />
          Bids make the prize pot bigger. They do not change anyone’s chance of winning.
        </p>
      )}
    </Panel>
  );
}

export function PrizePoolCard({
  economy,
  stats,
  final,
  className,
}: {
  economy: TableEconomy;
  stats?: EconomyStats | null;
  /** Settled gross pool. When present the card shows final values. */
  final?: { grossPool: string; deduction: string; distributable: string } | null;
  className?: string;
}) {
  const gross = final?.grossPool ?? stats?.estimatedPool ?? "0";
  const preview = final ? null : previewAllocation(gross, economy.payout.deductionPercent, economy.payout.tiers, totalWinners(economy));
  const deduction = final?.deduction ?? preview?.deduction ?? "0.00";
  const distributable = final?.distributable ?? preview?.distributable ?? gross;
  return (
    <Panel tone="gold" className={className}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="type-section">{final ? "Final prize pot" : "Prize pot so far"}</h2>
        <Badge tone={final ? "emerald" : "gold"}>{final ? "Paid out" : "Estimate"}</Badge>
      </div>
      <p className="font-display mt-3 text-5xl font-semibold gold-text" data-testid="prize-pool">{credits(gross)}</p>
      <dl className="mt-4 space-y-1.5 text-base">
        {stats && !final && (
          <>
            <div className="flex justify-between"><dt className="text-paper/75">Entry fees</dt><dd className="tabular-nums">{credits(stats.joiningFeesReserved)}</dd></div>
            <div className="flex justify-between"><dt className="text-paper/75">Bids ({stats.bidCount})</dt><dd className="tabular-nums">{credits(stats.bidsReserved)}</dd></div>
          </>
        )}
        <div className="flex justify-between"><dt className="text-paper/75">{economy.payout.deductionLabel} ({economy.payout.deductionPercent}%)</dt><dd className="tabular-nums ">−{credits(deduction)}</dd></div>
        <div className="flex justify-between border-t border-line-soft pt-1.5 font-semibold"><dt>Shared between winners</dt><dd className="tabular-nums text-accent">{credits(distributable)}</dd></div>
      </dl>
      {!final && (
        <p className="mt-3 text-sm text-paper/75">
          The pot changes as players join, bid or leave. The final amount is worked out after the draw.
        </p>
      )}
    </Panel>
  );
}

export function totalWinners(economy: TableEconomy) {
  return economy.payout.tiers.reduce((max, tier) => Math.max(max, tier.toRank), 0);
}

export function WinnerDistribution({
  economy,
  pool,
  final,
  className,
}: {
  economy: TableEconomy;
  pool?: string;
  final?: Array<{ winnerNumber: number; tier: string; amount: string }>;
  className?: string;
}) {
  const winners = totalWinners(economy);
  const preview = pool ? previewAllocation(pool, economy.payout.deductionPercent, economy.payout.tiers, winners) : null;
  return (
    <Panel className={className}>
      <div className="flex items-center justify-between">
        <h2 className="type-section">How prizes are shared</h2>
        <Trophy className="size-5 text-gold" />
      </div>
      <ol className="mt-4 space-y-2">
        {economy.payout.tiers.map((tier) => {
          const count = tier.toRank - tier.fromRank + 1;
          const example = preview?.lines.find((line) => line.winnerNumber === tier.fromRank);
          const settled = final?.find((line) => line.winnerNumber === tier.fromRank);
          return (
            <li key={`${tier.fromRank}-${tier.toRank}`} className="rounded-xl border border-line-soft bg-ink-2/60 p-3">
              <div className="flex items-center justify-between gap-3">
                <span className="text-base font-bold">
                  {tier.label || (count === 1 ? `Winner ${tier.fromRank}` : `Winners ${tier.fromRank}–${tier.toRank}`)}
                </span>
                <span className="font-display text-lg font-semibold text-gold-bright tabular-nums">{tier.percent}%</span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/5">
                <div className="h-full rounded-full bg-[linear-gradient(90deg,#b98a37,#f5d998)]" style={{ width: `${tier.percent}%` }} />
              </div>
              <p className="mt-1.5 text-sm text-mist">
                {count > 1 ? `Shared equally between ${count} winners. ` : ""}
                {settled
                  ? <>Won <strong className="text-accent">{credits(settled.amount)}</strong>{tier.fromRank !== tier.toRank && " each"}</>
                  : example
                    ? <>About <strong className="text-paper">{credits(example.amount)}</strong>{tier.fromRank !== tier.toRank && " each"} right now</>
                    : null}
              </p>
            </li>
          );
        })}
      </ol>
      <p className="mt-3 flex items-center gap-1.5 text-sm text-mist">
        <ShieldCheck className="size-4 shrink-0 text-accent" />
        Winners are picked at random, and anyone can check the draw was fair.
      </p>
    </Panel>
  );
}

export function DemoCreditNotice({ className }: { className?: string }) {
  return (
    <p className={cn("flex items-start gap-2 rounded-xl border border-gold/30 bg-gold/8 px-4 py-3 text-[0.9375rem] text-gold-bright", className)}>
      <Coins className="mt-0.5 size-4 shrink-0" />
      Demo credits are play money. They can&apos;t be bought, sold, swapped or cashed out. Real money and crypto play are turned off.
    </p>
  );
}
