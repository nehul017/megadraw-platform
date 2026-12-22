"use client";

import { Bitcoin, CheckCircle2, Coins, Gift, Lock, ShieldCheck, Trophy, Wallet } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { BidPanel, bidIssue } from "@/components/casino/bid-panel";
import { DigitalChip } from "@/components/casino/digital-chip";
import { ConfirmationDialog, PremiumModal } from "@/components/casino/premium-modal";
import { Badge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { FormStatus } from "@/features/auth/form-status";
import { cn } from "@/lib/cn";
import { FriendlyDate } from "@/components/ui/friendly-date";
import { formatDateTime } from "@/lib/format";
import { fromMinor, toMinor } from "@/lib/payout";
import { ApiError } from "@/services/api-error";
import { claimDemoCredits, getWallets, joinTableWithStake, newIdempotencyKey, placeBid } from "@/services/finance";
import { leaveTable } from "@/services/tables";
import { assetAmount, credits, type Membership, type TableEconomy, type Wallets } from "@/types/finance";
import type { PublicTable } from "@/types/table";

function errorMessage(caught: unknown, fallback: string) {
  return caught instanceof ApiError ? caught.message : fallback;
}

function bidDeadline(table: PublicTable, economy: TableEconomy) {
  return economy.bidding.deadline ?? table.registrationClosesAt ?? table.drawScheduledAt;
}

function Row({ label, value, strong }: { label: string; value: React.ReactNode; strong?: boolean }) {
  return (
    <div className={cn("flex items-center justify-between gap-4 py-2.5 text-base", strong && "text-lg font-bold")}>
      <dt className="text-mist">{label}</dt>
      <dd className="text-right tabular-nums">{value}</dd>
    </div>
  );
}

export function ParticipationPanel({
  table,
  economy,
  membership,
  signedIn,
}: {
  table: PublicTable;
  economy: TableEconomy;
  membership: Membership | null;
  signedIn: boolean;
}) {
  const router = useRouter();
  const [flowOpen, setFlowOpen] = useState(false);
  const [bidOpen, setBidOpen] = useState(false);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const [renderedAt] = useState(() => Date.now());
  const joined = Boolean(membership);
  const registration = table.registrationOpen && ["open", "almost_full", "full"].includes(table.status);
  const full = table.status === "full" || table.currentParticipants >= table.maxParticipants;
  const deadline = bidDeadline(table, economy);
  const biddingOpen = economy.bidding.enabled && registration && Date.parse(deadline) > renderedAt;
  const bidsUsed = membership?.bids.length ?? 0;
  const canBid = joined && biddingOpen && bidsUsed < economy.bidding.maxBidsPerUser;
  const reservedTotal = membership
    ? fromMinor(membership.bids.filter((b) => b.status === "reserved").reduce((sum, b) => sum + (toMinor(b.amount) ?? BigInt(0)), toMinor(membership.joiningFee) ?? BigInt(0)))
    : "0";

  async function leave() {
    setError("");
    try {
      await leaveTable(table.slug);
      setLeaveOpen(false);
      startTransition(() => router.refresh());
    } catch (caught) {
      setLeaveOpen(false);
      setError(errorMessage(caught, "Could not release your seat. Try again."));
    }
  }

  return (
    <div className="space-y-4" aria-live="polite">
      {joined && membership ? (
        <div className="rounded-lg border border-accent/40 bg-[#0d3524]/60 p-4">
          <p className="flex items-center gap-2 text-base font-bold text-accent"><CheckCircle2 className="size-5" /> Your seat is reserved</p>
          <dl className="mt-3">
            <Row label="Entry fee held" value={credits(membership.joiningFee)} />
            {membership.bids.map((bid) => (
              <Row key={bid.id} label={`Bid ${bid.reference}`} value={<span className="flex items-center gap-2">{credits(bid.amount)}<Badge tone={bid.status === "reserved" ? "gold" : bid.status === "captured" ? "emerald" : "slate"}>{bid.status}</Badge></span>} />
            ))}
            <Row label="Total reserved" value={<span className="text-gold">{credits(reservedTotal)}</span>} strong />
          </dl>
        </div>
      ) : null}

      {error && <FormStatus tone="error" message={error} />}

      {!signedIn ? (
        registration && !full
          ? <ButtonLink className="btn-shine w-full" variant="gold" size="2xl" href={`/login?next=/tables/${table.slug}`}>Log in to Join</ButtonLink>
          : <p className="text-base text-mist">{table.status === "upcoming" ? "Joining hasn’t opened yet. Check back soon!" : "Joining is closed for this table."}</p>
      ) : joined ? (
        <div className="flex flex-wrap gap-2">
          {canBid && <Button variant="gold" size="lg" className="grow" onClick={() => setBidOpen(true)}><Coins className="size-5" /> Add a bid</Button>}
          {registration && <Button variant="outline" size="lg" className="grow" disabled={pending} onClick={() => setLeaveOpen(true)}>Leave table</Button>}
          {!registration && <p className="text-base text-mist">Joining has closed. Your seat is locked in for the draw. Good luck!</p>}
        </div>
      ) : registration && !full ? (
        <Button variant="gold" size="2xl" className="btn-shine w-full" onClick={() => setFlowOpen(true)} data-testid="take-seat">
          <DigitalChip size={30} tone="emerald" /> Join Table
        </Button>
      ) : (
        <p className="text-base text-mist">
          {table.status === "upcoming" ? table.registrationOpensAt ? `Joining opens ${formatDateTime(table.registrationOpensAt)}.` : "Joining hasn’t opened yet." : full && registration ? "All seats are taken." : "Joining has closed for this table."}
        </p>
      )}

      {flowOpen && (
        <JoinFlow table={table} economy={economy} onClose={() => setFlowOpen(false)}
          onJoined={() => startTransition(() => router.refresh())} />
      )}
      {bidOpen && (
        <BidDialog table={table} economy={economy} onClose={() => setBidOpen(false)}
          onPlaced={() => { setBidOpen(false); startTransition(() => router.refresh()); }} />
      )}
      {leaveOpen && (
        <ConfirmationDialog title="Leave this table?" confirmLabel="Leave and release credits" tone="danger"
          busy={pending} onClose={() => setLeaveOpen(false)} onConfirm={() => startTransition(leave)}>
          <p>Your seat will be freed up and someone else may take it.</p>
          <p>Your entry fee and any bids ({credits(reservedTotal)} demo credits) go straight back to your balance.</p>
        </ConfirmationDialog>
      )}
    </div>
  );
}

function WalletOption({
  selected, disabled, icon, title, detail, balance, reason, onSelect,
}: {
  selected: boolean; disabled?: boolean; icon: React.ReactNode; title: string; detail: string;
  balance: string; reason?: string; onSelect?: () => void;
}) {
  return (
    <label className={cn(
      "flex cursor-pointer items-center gap-3 rounded-2xl border p-4 transition",
      disabled ? "cursor-not-allowed border-line-soft opacity-55" : selected ? "border-gold bg-gold/8" : "border-line hover:border-gold/40",
    )}>
      <input type="radio" name="wallet" className="sr-only" checked={selected} disabled={disabled} readOnly={!onSelect} onChange={onSelect} />
      <span className="grid size-10 place-items-center rounded-xl bg-white/5">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{title}</span>
        <span className="block text-sm text-mist">{reason ?? detail}</span>
      </span>
      <span className="text-right">
        <span className="block type-money">{balance}</span>
        {disabled ? <Lock className="ml-auto size-3.5 text-mist" /> : selected ? <CheckCircle2 className="ml-auto size-4 text-gold" /> : null}
      </span>
    </label>
  );
}

function JoinFlow({ table, economy, onClose, onJoined }: {
  table: PublicTable; economy: TableEconomy; onClose: () => void; onJoined: () => void;
}) {
  const steps = ["Table", "Wallet", "Entry fee", ...(economy.bidding.enabled ? ["Bid"] : []), "Confirm"];
  const [step, setStep] = useState(0);
  const [wallets, setWallets] = useState<Wallets | null>(null);
  const [loadError, setLoadError] = useState("");
  const [withBid, setWithBid] = useState(economy.bidding.enabled);
  const [bid, setBid] = useState(economy.bidding.defaultBid);
  const [accept, setAccept] = useState({ demo: false, odds: !economy.bidding.enabled, rules: false });
  const [idempotencyKey, setKey] = useState(newIdempotencyKey);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [claiming, setClaiming] = useState(false);

  useEffect(() => {
    getWallets().then(setWallets).catch((caught) => setLoadError(errorMessage(caught, "Could not load your wallets.")));
  }, []);

  const name = steps[step];
  const fee = toMinor(economy.joiningFee) ?? BigInt(0);
  const stake = withBid && economy.bidding.enabled ? toMinor(bid) ?? BigInt(0) : BigInt(0);
  const total = fee + stake;
  const available = wallets ? toMinor(wallets.internal.available) ?? BigInt(0) : BigInt(0);
  const enough = available >= total;
  const bidProblem = withBid && economy.bidding.enabled ? bidIssue(bid, economy.bidding) : null;

  async function claim() {
    setClaiming(true);
    setError("");
    try {
      await claimDemoCredits();
      setWallets(await getWallets());
    } catch (caught) {
      setError(errorMessage(caught, "Could not add demo credits."));
    } finally {
      setClaiming(false);
    }
  }

  async function submit() {
    setBusy(true);
    setError("");
    try {
      await joinTableWithStake(table.slug, {
        idempotencyKey,
        ...(withBid && economy.bidding.enabled ? { bidAmount: bid } : {}),
      });
      setDone(true);
      onJoined();
    } catch (caught) {
      setError(errorMessage(caught, "We could not confirm your seat. Nothing was charged; try again."));
      // A definitive rejection means the next attempt is a new request.
      if (caught instanceof ApiError && caught.status < 500) setKey(newIdempotencyKey());
    } finally {
      setBusy(false);
    }
  }

  const canContinue =
    name === "Wallet" ? Boolean(wallets) :
    name === "Entry fee" ? available >= fee :
    name === "Bid" ? !bidProblem && enough :
    name === "Confirm" ? accept.demo && accept.odds && accept.rules && enough && !bidProblem :
    true;

  if (done) {
    return (
      <PremiumModal title="Seat confirmed" eyebrow={table.name} onClose={onClose}
        footer={<Button variant="gold" onClick={onClose}>Back to the table</Button>}>
        <div className="flex flex-col items-center py-4 text-center">
          <div className="relative grid place-items-center py-4">
            <div aria-hidden className="sunburst absolute -inset-x-28 bottom-1/2 h-32" />
            <DigitalChip size={112} tone="gold" value="✓" className="rise relative" />
          </div>
          <p className="mt-5 type-table-title">You’re in! Good luck at {table.name}</p>
          <p className="mt-2 max-w-sm text-base text-mist">
            {credits(fromMinor(total))} demo credits are held for your seat. They go into the prize pot after the draw, or come back to you if you leave before joining closes or the table is cancelled.
          </p>
          <p className="mt-4 text-lg font-bold text-gold-bright">Draw: <FriendlyDate value={table.drawScheduledAt} /></p>
          <div className="mt-4 flex flex-wrap justify-center gap-4 text-sm">
            <Link href="/dashboard/my-tables" className="font-bold text-gold underline underline-offset-4 hover:text-gold-bright">Go to My Tables</Link>
            <Link href="/dashboard/transactions" className="text-mist underline underline-offset-4 hover:text-paper">See my credit history</Link>
          </div>
        </div>
      </PremiumModal>
    );
  }

  return (
    <PremiumModal
      title={name === "Table" ? "Check the table" : name === "Wallet" ? "Pay with" : name === "Entry fee" ? "Entry fee" : name === "Bid" ? "Add a bid (optional)" : "Confirm and join"}
      eyebrow={table.name}
      steps={steps}
      step={step}
      onClose={onClose}
      footer={
        <>
          {step > 0 && <Button variant="outline" disabled={busy} onClick={() => setStep(step - 1)}>Back</Button>}
          {name !== "Confirm"
            ? <Button variant="gold" disabled={!canContinue} onClick={() => setStep(step + 1)}>Continue</Button>
            : <Button variant="gold" disabled={!canContinue || busy} onClick={submit} data-testid="confirm-seat">
                {busy ? "Joining…" : `Join for ${credits(fromMinor(total))} credits`}
              </Button>}
        </>
      }
    >
      {loadError && <FormStatus tone="error" message={loadError} />}
      {name === "Table" && (
        <div className="space-y-4">
          <dl className="divide-y rounded-lg border bg-ink-2/60 px-4 py-1">
            <Row label="Players" value={`${table.currentParticipants} / ${table.maxParticipants}`} />
            <Row label="Winners" value={table.winnerCount} />
            <Row label="Joining closes" value={<FriendlyDate value={table.registrationClosesAt ?? table.drawScheduledAt} />} />
            <Row label="Draw" value={<FriendlyDate value={table.drawScheduledAt} />} />
            <Row label="Entry fee" value={Number(economy.joiningFee) ? credits(economy.joiningFee) : "Free"} />
            <Row label="Bids" value={economy.bidding.enabled ? `${credits(economy.bidding.minBid)} – ${credits(economy.bidding.maxBid)}` : "Not used"} />
            <Row label={economy.payout.deductionLabel} value={`${economy.payout.deductionPercent}%`} />
          </dl>
          {table.rules && <p className="whitespace-pre-line rounded-2xl border border-line-soft p-4 text-sm text-mist">{table.rules}</p>}
          <p className="flex gap-2 text-sm text-mist"><ShieldCheck className="size-5 shrink-0 text-accent" />Winners are picked at random. Every player has the same chance, no matter how much they bid.</p>
        </div>
      )}
      {name === "Wallet" && (
        <div className="space-y-3" role="radiogroup" aria-label="Wallet">
          {!wallets && !loadError && <div className="h-20 animate-pulse rounded-2xl bg-white/5" />}
          {wallets && (
            <>
              <WalletOption selected icon={<Wallet className="size-5 text-accent" />} title="Internal credit wallet"
                detail="Demo credits, no cash value" balance={credits(wallets.internal.available)} />
              {wallets.crypto.map(({ asset, account }) => (
                <WalletOption key={asset.key} selected={false} disabled icon={<Bitcoin className="size-5 text-accent-2" />}
                  title={`${asset.symbol} on ${asset.network}`} detail={asset.name}
                  balance={assetAmount(account.available, asset.symbol)}
                  reason="Crypto participation is disabled until legal and provider approvals are verified" />
              ))}
              <p className="text-sm text-mist">Demo credits and crypto are kept apart and can&apos;t be swapped.</p>
            </>
          )}
        </div>
      )}
      {name === "Entry fee" && wallets && (
        <div className="space-y-4">
          <div className="flex items-center gap-4 room-felt rounded-xl border border-gold/45 p-5">
            <DigitalChip size={68} tone={fee ? "gold" : "emerald"} />
            <div>
              <p className="font-semibold text-paper/80">Entry fee</p>
              <p className="text-4xl font-extrabold tracking-tight text-gold-bright">{fee ? credits(economy.joiningFee) : "Free"}</p>
            </div>
          </div>
          <dl className="divide-y rounded-lg border bg-ink-2/60 px-4 py-1">
            <Row label="Available now" value={credits(wallets.internal.available)} />
            <Row label="Held for this seat" value={`−${credits(economy.joiningFee)}`} />
            <Row label="Available after joining" value={credits(fromMinor(available - fee))} strong />
          </dl>
          <p className="text-sm text-mist">The fee is held, not spent yet. You get it back if you leave before joining closes or the table is cancelled.</p>
          {available < fee && (
            <div className="rounded-2xl border border-rose/30 bg-rose/8 p-4 text-sm">
              <p className="text-[#ffc2bc]">You need {credits(fromMinor(fee - available))} more demo credits.</p>
              {wallets.policy.demoCreditsEnabled && (
                <Button className="mt-3" size="sm" variant="secondary" disabled={claiming} onClick={claim}>
                  <Gift className="size-4" /> {claiming ? "Adding…" : `Claim ${credits(wallets.policy.demoGrantAmount)} daily demo credits`}
                </Button>
              )}
            </div>
          )}
        </div>
      )}
      {name === "Bid" && wallets && (
        <div className="space-y-4">
          <label className="flex items-center gap-3 rounded-2xl border border-line-soft p-4 font-semibold">
            <input type="checkbox" className="size-5 accent-gold" checked={withBid} onChange={(e) => setWithBid(e.target.checked)} />
            Add a bid to make the prize pot bigger
          </label>
          {withBid && <BidPanel bidding={economy.bidding} value={bid} onChange={setBid} available={fromMinor(available - fee)} />}
          <p className="flex gap-2 rounded-xl bg-white/4 p-3 text-sm text-mist"><Trophy className="size-5 shrink-0 text-gold" />Bids make the prize pot bigger. They do not improve your odds; every seat has an equal chance.</p>
          {!enough && <p className="text-sm text-[#ffc2bc]">Not enough available demo credits for the fee and this bid.</p>}
        </div>
      )}
      {name === "Confirm" && (
        <div className="space-y-4">
          <dl className="divide-y rounded-lg border bg-ink-2/60 px-4 py-1">
            <Row label="Paying with" value="Demo credits" />
            <Row label="Entry fee" value={credits(economy.joiningFee)} />
            {economy.bidding.enabled && <Row label="Bid" value={withBid ? credits(bid) : "None"} />}
            <Row label="Total reserved" value={<span className="text-gold">{credits(fromMinor(total))}</span>} strong />
          </dl>
          {[
            ["demo", "I understand these are demo credits with no monetary value. No real money or crypto is used."],
            ["odds", "I understand bids make the prize pot bigger and do not change my chance of winning."],
            ["rules", "I have read the table rules and how the prizes are shared."],
          ].filter(([key]) => key !== "odds" || economy.bidding.enabled).map(([key, text]) => (
            <label key={key} className="flex items-start cursor-pointer gap-3 rounded-lg border p-3.5 transition hover:border-gold/50 has-checked:border-gold/60 has-checked:bg-gold/8">
              <input type="checkbox" className="mt-1 size-5 shrink-0 accent-gold"
                checked={accept[key as keyof typeof accept]}
                onChange={(e) => setAccept((prev) => ({ ...prev, [key]: e.target.checked }))} />
              <span className="text-mist">{text}</span>
            </label>
          ))}
          {error && <FormStatus tone="error" message={error} />}
        </div>
      )}
    </PremiumModal>
  );
}

function BidDialog({ table, economy, onClose, onPlaced }: {
  table: PublicTable; economy: TableEconomy; onClose: () => void; onPlaced: () => void;
}) {
  const [bid, setBid] = useState(economy.bidding.defaultBid);
  const [wallets, setWallets] = useState<Wallets | null>(null);
  const [key, setKey] = useState(newIdempotencyKey);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => { getWallets().then(setWallets).catch(() => undefined); }, []);
  const problem = bidIssue(bid, economy.bidding);

  async function submit() {
    setBusy(true);
    setError("");
    try {
      await placeBid(table.slug, { amount: bid, idempotencyKey: key });
      onPlaced();
    } catch (caught) {
      setError(errorMessage(caught, "Your bid was not placed. Try again."));
      if (caught instanceof ApiError && caught.status < 500) setKey(newIdempotencyKey());
    } finally {
      setBusy(false);
    }
  }

  return (
    <PremiumModal title="Add a bid" eyebrow={table.name} onClose={onClose}
      footer={<>
        <Button variant="outline" disabled={busy} onClick={onClose}>Cancel</Button>
        <Button variant="gold" disabled={busy || Boolean(problem)} onClick={submit}>{busy ? "Adding…" : `Add ${problem ? "bid" : `${credits(bid)} credits`}`}</Button>
      </>}>
      <div className="space-y-4">
        <BidPanel bidding={economy.bidding} value={bid} onChange={setBid} available={wallets?.internal.available} />
        <p className="text-sm text-mist">Bids close {formatDateTime(bidDeadline(table, economy))}. You get your bids back if you leave before joining closes or the table is cancelled. Bids do not change your chance of winning.</p>
        {error && <FormStatus tone="error" message={error} />}
      </div>
    </PremiumModal>
  );
}
