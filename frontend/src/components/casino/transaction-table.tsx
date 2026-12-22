import { ArrowDownLeft, ArrowUpRight, Lock, Undo2 } from "lucide-react";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/cn";
import { formatDateTime } from "@/lib/format";
import { assetAmount, credits, ledgerTypeLabels, type LedgerTransaction } from "@/types/finance";

function signed(value: string | undefined, tx: LedgerTransaction) {
  if (value === undefined) return null;
  const n = Number(value);
  if (!n) return <span className="text-mist">—</span>;
  const text = tx.kind === "crypto" ? assetAmount(value.replace("-", ""), tx.asset) : credits(Math.abs(n));
  return <span className={cn("type-money", n > 0 ? "text-accent" : "text-[#fca5a5]")}>{n > 0 ? "+" : "−"}{text}</span>;
}

function Icon({ tx }: { tx: LedgerTransaction }) {
  const reserved = Number(tx.reservedChange ?? 0);
  const available = Number(tx.availableChange ?? 0);
  if (tx.type === "COMPENSATION") return <Undo2 className="size-4 text-gold" />;
  if (reserved > 0) return <Lock className="size-4 text-gold" />;
  if (available > 0) return <ArrowDownLeft className="size-4 text-accent" />;
  return <ArrowUpRight className="size-4 text-mist" />;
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
  if (!items.length) return <p className="rounded-2xl border border-dashed border-line p-8 text-center text-sm text-mist">{empty}</p>;
  return (
    <div className="overflow-x-auto rounded-2xl border border-line-soft">
      <table className="w-full min-w-[720px] text-left text-sm">
        <thead className="bg-ink-2/80 text-xs text-mist">
          <tr>
            <th scope="col" className="px-4 py-3 font-medium">Transaction</th>
            <th scope="col" className="px-4 py-3 font-medium">Reference</th>
            {perspective === "member" ? (
              <>
                <th scope="col" className="px-4 py-3 text-right font-medium">Available</th>
                <th scope="col" className="px-4 py-3 text-right font-medium">Reserved</th>
              </>
            ) : (
              <th scope="col" className="px-4 py-3 text-right font-medium">Amount</th>
            )}
            <th scope="col" className="px-4 py-3 font-medium">Status</th>
            <th scope="col" className="px-4 py-3 font-medium">Date (UTC)</th>
            {actions && <th scope="col" className="px-4 py-3"><span className="sr-only">Actions</span></th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-line-soft">
          {items.map((tx) => (
            <tr key={tx.id} className="bg-surface/40 hover:bg-surface-2/60">
              <td className="px-4 py-3">
                <div className="flex items-center gap-3">
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-white/5"><Icon tx={tx} /></span>
                  <div className="min-w-0">
                    <p className="font-medium">{ledgerTypeLabels[tx.type] ?? tx.type}</p>
                    <p className="max-w-[18rem] truncate text-xs text-mist">{tx.memo || (tx.kind === "crypto" ? tx.asset : "Internal credits")}</p>
                  </div>
                </div>
              </td>
              <td className="px-4 py-3 font-mono text-xs text-mist">{tx.reference}</td>
              {perspective === "member" ? (
                <>
                  <td className="px-4 py-3 text-right">{signed(tx.availableChange, tx)}</td>
                  <td className="px-4 py-3 text-right">{signed(tx.reservedChange, tx)}</td>
                </>
              ) : (
                <td className="px-4 py-3 text-right type-money">{tx.kind === "crypto" ? assetAmount(tx.amount, tx.asset) : credits(tx.amount)}</td>
              )}
              <td className="px-4 py-3">
                <div className="flex flex-wrap gap-1">
                  <Badge tone={tx.state === "committed" ? "emerald" : tx.state === "pending" ? "gold" : "rose"}>{tx.state}</Badge>
                  {tx.simulated && <Badge tone="violet">Simulated</Badge>}
                  {tx.reversalOf && <Badge tone="gold">Reversal</Badge>}
                </div>
              </td>
              <td className="px-4 py-3 text-xs whitespace-nowrap text-mist">{formatDateTime(tx.createdAt)}</td>
              {actions && <td className="px-4 py-3 text-right">{actions(tx)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
