import { Bitcoin, Coins, Info, Lock, ShieldCheck, Trophy, Wallet } from "lucide-react";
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
        "casino-panel rounded-2xl p-5",
        tone === "gold" && "border-gold/35",
        tone === "felt" && "border-felt/60 bg-[linear-gradient(180deg,rgb(8_124_84/22%),rgb(17_23_34/96%))]",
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
    <Panel tone={isCrypto ? "default" : "felt"} className={className}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className={cn("grid size-10 place-items-center rounded-xl", isCrypto ? "bg-accent-2/15 text-accent-2" : "bg-felt/30 text-accent")}>
            {isCrypto ? <Bitcoin className="size-5" /> : <Wallet className="size-5" />}
          </span>
          <div>
            <p className="font-display text-xl font-semibold text-paper">{title ?? (isCrypto ? `${symbol} balance` : "Demo Credits")}</p>
            <p className="text-sm text-mist">
              {isCrypto ? asset?.name ?? symbol : "Play money · no cash value"}
            </p>
          </div>
        </div>
        <Badge tone={isCrypto ? "violet" : "gold"}>{isCrypto ? "Kept separate" : "Demo"}</Badge>
      </div>
      <p className="font-display mt-5 text-4xl font-semibold text-gold-bright tabular-nums" data-testid={`balance-${account.kind}-${account.asset}`}>
        {format(account.available)}
      </p>
      <p className="mt-1 text-sm font-bold text-mist">Ready to play</p>
      <div className="mt-4 flex items-center justify-between rounded-xl border border-line-soft bg-black/30 px-3 py-2.5 text-base">
        <span className="flex items-center gap-1.5 text-mist"><Lock className="size-4" /> Held for your tables</span>
        <span className="type-money text-paper">{format(account.reserved)}</span>
      </div>
      {footer ? <div className="mt-4">{footer}</div> : null}
    </Panel>
  );
}

export function JoiningFeeCard({ economy, className }: { economy: TableEconomy; className?: string }) {
  const free = Number(economy.joiningFee) === 0;
  return (
    <Panel className={className}>
      <div className="flex items-center justify-between">
        <p className="type-label text-gold">Entry fee</p>
        <DigitalChip tone="gold" size={36} />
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
        <p className="type-label text-gold">{final ? "Final prize pot" : "Prize pot so far"}</p>
        <Badge tone={final ? "emerald" : "gold"}>{final ? "Paid out" : "Growing"}</Badge>
      </div>
      <p className="font-display mt-3 text-4xl font-semibold gold-text" data-testid="prize-pool">{credits(gross)}</p>
      <dl className="mt-4 space-y-1.5 text-base">
        {stats && !final && (
          <>
            <div className="flex justify-between"><dt className="text-mist">Entry fees</dt><dd className="tabular-nums">{credits(stats.joiningFeesReserved)}</dd></div>
            <div className="flex justify-between"><dt className="text-mist">Bids ({stats.bidCount})</dt><dd className="tabular-nums">{credits(stats.bidsReserved)}</dd></div>
          </>
        )}
        <div className="flex justify-between"><dt className="text-mist">{economy.payout.deductionLabel} ({economy.payout.deductionPercent}%)</dt><dd className="tabular-nums text-rose">−{credits(deduction)}</dd></div>
        <div className="flex justify-between border-t border-line-soft pt-1.5 font-semibold"><dt>Shared between winners</dt><dd className="tabular-nums text-accent">{credits(distributable)}</dd></div>
      </dl>
      {!final && (
        <p className="mt-3 text-sm text-mist">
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
        <p className="type-label text-gold">How prizes are shared</p>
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
                <div className="h-full rounded-full bg-[linear-gradient(90deg,#d9b46a,#18d69a)]" style={{ width: `${tier.percent}%` }} />
              </div>
              <p className="mt-1.5 text-sm text-mist">
                {count > 1 ? `Shared equally between ${count} winners. ` : ""}
                {settled
                  ? <>Won <strong className="text-accent">{credits(settled.amount)}</strong> each</>
                  : example
                    ? <>About <strong className="text-paper">{credits(example.amount)}</strong> each right now</>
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
    <p className={cn("flex items-start gap-2 rounded-xl border border-gold/25 bg-gold/8 px-3 py-2.5 text-sm text-gold", className)}>
      <Coins className="mt-0.5 size-4 shrink-0" />
      Demo credits are play money. They can&apos;t be bought, sold, swapped or cashed out. Real money and crypto play are turned off.
    </p>
  );
}
