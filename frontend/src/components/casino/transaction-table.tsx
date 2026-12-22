import { ArrowDownLeft, ArrowUpRight, Lock, Undo2 } from "lucide-react";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/cn";
import { formatDateTime } from "@/lib/format";
import { assetAmount, credits, ledgerTypeLabels, type LedgerTransaction } from "@/types/finance";

function signed(value: string | undefined, tx: LedgerTransaction) {
  if (value === undefined) return null;
  const n = Number(value);
  if (!n) return null;
  const text = tx.kind === "crypto" ? assetAmount(value.replace("-", ""), tx.asset) : credits(Math.abs(n));
  return <span className={cn("type-money", n > 0 ? "text-accent" : "text-[#ffb3ab]")}>{n > 0 ? "+" : "−"}{text}</span>;
}

function Icon({ tx }: { tx: LedgerTransaction }) {
  const reserved = Number(tx.reservedChange ?? 0);
  const available = Number(tx.availableChange ?? 0);
  if (tx.type === "COMPENSATION") return <Undo2 className="size-4 text-gold" />;
  if (reserved > 0) return <Lock className="size-4 text-gold" />;
  if (available > 0) return <ArrowDownLeft className="size-4 text-accent" />;
  return <ArrowUpRight className="size-4 text-mist" />;
}

/** Members read a plain list: what happened, and what it did to each balance. */
function MemberLedger({ items }: { items: LedgerTransaction[] }) {
  return (
    <ul className="casino-panel divide-y overflow-hidden rounded-xl">
      {items.map((tx) => {
        const available = signed(tx.availableChange, tx);
        const held = signed(tx.reservedChange, tx);
        return (
          <li key={tx.id} className="flex items-center gap-3.5 px-4 py-3.5 hover:bg-white/3 sm:px-5">
            <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-full border bg-black/35"><Icon tx={tx} /></span>
            <div className="min-w-0 flex-1">
              <p className="font-bold">{ledgerTypeLabels[tx.type] ?? tx.type}</p>
              {tx.memo && <p className="truncate text-[0.9375rem] text-mist">{tx.memo}</p>}
              <p className="text-sm text-muted">{formatDateTime(tx.createdAt)}<span className="max-sm:hidden">, ref {tx.reference}</span></p>
              {(tx.simulated || tx.reversalOf || tx.state !== "committed") && (
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {tx.state !== "committed" && <Badge tone={tx.state === "pending" ? "gold" : "rose"}>{tx.state}</Badge>}
                  {tx.simulated && <Badge tone="violet">Simulated</Badge>}
                  {tx.reversalOf && <Badge tone="gold">Correction</Badge>}
                </div>
              )}
            </div>
            <dl className="shrink-0 text-right text-lg">
              {available && <div><dt className="sr-only">Ready to play</dt><dd>{available}</dd></div>}
              {held && <div className="text-[0.9375rem]"><dt className="mr-1.5 inline text-mist">Held</dt><dd className="inline">{held}</dd></div>}
              {!available && !held && <div><dt className="sr-only">Amount</dt><dd className="type-money">{tx.kind === "crypto" ? assetAmount(tx.amount, tx.asset) : credits(tx.amount)}</dd></div>}
            </dl>
          </li>
        );
      })}
    </ul>
  );
}

export function TransactionTable({
  items,
  perspective = "member",
  actions,
  empty = "No transactions yet.",
}: {
  items: LedgerTransaction[];
  /** Members see their own balance effect; staff see the journal amount. */
  perspective?: "member" | "staff";
  actions?: (tx: LedgerTransaction) => ReactNode;
  empty?: string;
}) {
  if (!items.length) return <p className="casino-panel rounded-xl p-6 text-center text-mist">{empty}</p>;
  if (perspective === "member") return <MemberLedger items={items} />;
  return (
    <div className="relative overflow-x-auto rounded-xl border border-line-soft">
      <table className="block w-full text-left text-sm md:table md:min-w-[720px]">
        <thead className="hidden bg-ink-2/80 text-xs text-mist md:table-header-group">
          <tr>
            <th scope="col" className="px-4 py-3 font-medium">Transaction</th>
            <th scope="col" className="hidden px-4 py-3 font-medium md:table-cell">Reference</th>
            <th scope="col" className="px-4 py-3 text-right font-medium">Amount</th>
            <th scope="col" className="hidden px-4 py-3 font-medium md:table-cell">Status</th>
            <th scope="col" className="hidden px-4 py-3 font-medium md:table-cell">Date (UTC)</th>
            {actions && <th scope="col" className="px-4 py-3"><span className="sr-only">Actions</span></th>}
          </tr>
        </thead>
        <tbody className="block divide-y divide-line-soft md:table-row-group">
          {items.map((tx) => (
            <tr key={tx.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-start bg-surface/40 md:table-row hover:bg-surface-2/60">
              <td className="px-4 py-3">
                <div className="flex items-center gap-3">
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-white/5"><Icon tx={tx} /></span>
                  <div className="min-w-0">
                    <p className="font-medium">{ledgerTypeLabels[tx.type] ?? tx.type}</p>
                    <p className="max-w-[18rem] text-xs wrap-anywhere text-mist md:truncate">{tx.memo || (tx.kind === "crypto" ? tx.asset : "Internal credits")}</p>
                    <p className="mt-1 text-xs wrap-anywhere text-mist md:hidden">
                      {formatDateTime(tx.createdAt)}, {tx.state}{tx.simulated && ", simulated"}{tx.reversalOf && ", reversal"}
                      <span className="block font-mono">{tx.reference}</span>
                    </p>
                  </div>
                </div>
              </td>
              <td className="hidden px-4 py-3 font-mono text-xs text-mist md:table-cell">{tx.reference}</td>
              <td className="px-4 py-3 text-right type-money">{tx.kind === "crypto" ? assetAmount(tx.amount, tx.asset) : credits(tx.amount)}</td>
              <td className="hidden px-4 py-3 md:table-cell">
                <div className="flex flex-wrap gap-1">
                  <Badge tone={tx.state === "committed" ? "emerald" : tx.state === "pending" ? "gold" : "rose"}>{tx.state}</Badge>
                  {tx.simulated && <Badge tone="violet">Simulated</Badge>}
                  {tx.reversalOf && <Badge tone="gold">Reversal</Badge>}
                </div>
              </td>
              <td className="hidden px-4 py-3 text-xs whitespace-nowrap text-mist md:table-cell">{formatDateTime(tx.createdAt)}</td>
              {actions && <td className="col-span-2 px-4 pb-3 text-right empty:hidden md:py-3 md:empty:table-cell">{actions(tx)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
