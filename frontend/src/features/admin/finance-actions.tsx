"use client";

import { CheckCircle2, Gift, HandCoins, Undo2, Zap } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ConfirmationDialog } from "@/components/casino/premium-modal";
import { Button } from "@/components/ui/button";
import { Field, SelectInput, TextInput } from "@/components/ui/field";
import { FormStatus } from "@/features/auth/form-status";
import { ApiError } from "@/services/api-error";
import {
  allocateCredits, confirmTransfer, newIdempotencyKey, reverseTransaction, settleDraw, simulateDeposit,
} from "@/services/finance";
import { credits, ledgerTypeLabels, type LedgerTransaction } from "@/types/finance";

function useAction() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [, startTransition] = useTransition();
  async function run(action: () => Promise<string>) {
    setBusy(true);
    setMessage(null);
    try {
      setMessage({ tone: "success", text: await action() });
      startTransition(() => router.refresh());
      return true;
    } catch (caught) {
      setMessage({ tone: "error", text: caught instanceof ApiError ? caught.message : "The action failed." });
      return false;
    } finally {
      setBusy(false);
    }
  }
  return { busy, message, run };
}

export function AllocateCreditsForm() {
  const { busy, message, run } = useAction();
  const [form, setForm] = useState({ userId: "", amount: "100.00", reason: "" });
  const [key, setKey] = useState(newIdempotencyKey);
  const [confirm, setConfirm] = useState(false);
  return (
    <section className="casino-panel rounded-xl p-5">
      <h2 className="flex items-center gap-2 text-lg font-bold"><Gift className="size-4 text-gold" />Allocate demo credits</h2>
      <p className="mt-1 text-sm text-mist">Super admin only. Posts an audited ADMIN_CREDIT_ALLOCATION journal from the demo issuance account. Members only.</p>
      <div className="mt-4 grid gap-4 md:grid-cols-3">
        <Field label="Member user ID" htmlFor="alloc-user"><TextInput id="alloc-user" value={form.userId} onChange={(e) => setForm({ ...form, userId: e.target.value.trim() })} placeholder="24-character ID" /></Field>
        <Field label="Amount (credits)" htmlFor="alloc-amount"><TextInput id="alloc-amount" inputMode="decimal" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></Field>
        <Field label="Reason" htmlFor="alloc-reason"><TextInput id="alloc-reason" maxLength={200} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} /></Field>
      </div>
      <div className="mt-4 flex items-center justify-end gap-3">
        {message && <FormStatus tone={message.tone} message={message.text} className="mr-auto" />}
        <Button variant="gold" disabled={busy || !/^[a-f0-9]{24}$/i.test(form.userId) || form.reason.trim().length < 3} onClick={() => setConfirm(true)}>Allocate</Button>
      </div>
      {confirm && (
        <ConfirmationDialog title="Allocate demo credits?" confirmLabel="Post allocation" tone="gold" busy={busy}
          acknowledgement="I confirm this allocation is authorised. It cannot be edited, only reversed by a compensating entry."
          onClose={() => setConfirm(false)}
          onConfirm={async () => {
            const ok = await run(async () => {
              const tx = await allocateCredits({ ...form, idempotencyKey: key });
              return `Posted ${tx.reference} for ${credits(tx.amount)} credits.`;
            });
            setConfirm(false);
            if (ok) { setKey(newIdempotencyKey()); setForm({ userId: "", amount: "100.00", reason: "" }); }
          }}>
          <p>{credits(form.amount || "0")} demo credits to member {form.userId}.</p>
          <p>Reason: {form.reason}</p>
        </ConfirmationDialog>
      )}
    </section>
  );
}

const reversible = new Set(["DEMO_CREDIT_GRANT", "ADMIN_CREDIT_ALLOCATION", "CRYPTO_DEPOSIT_SIMULATED"]);

export function ReverseTransactionButton({ tx }: { tx: LedgerTransaction }) {
  const { busy, message, run } = useAction();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  if (!reversible.has(tx.type) || tx.state !== "committed" || tx.reversalOf) return null;
  return (
    <>
      <Button size="xs" variant="outline" onClick={() => setOpen(true)}><Undo2 className="size-3.5" />Reverse</Button>
      {message?.tone === "error" && <p className="mt-1 text-[0.8125rem] text-rose">{message.text}</p>}
      {open && (
        <ConfirmationDialog title={`Reverse ${tx.reference}?`} confirmLabel="Post compensating entry" tone="danger" busy={busy}
          acknowledgement="I understand the original entry stays in the ledger and a new compensating entry is posted."
          onClose={() => setOpen(false)}
          onConfirm={async () => {
            if (reason.trim().length < 3) return;
            await run(async () => {
              const r = await reverseTransaction(tx.id, reason);
              return `Compensating entry ${r.reference} posted.`;
            });
            setOpen(false);
          }}>
          <p>{ledgerTypeLabels[tx.type] ?? tx.type}, {credits(tx.amount)} {tx.asset}</p>
          <Field label="Reason (required)" htmlFor={`reason-${tx.id}`}>
            <TextInput id={`reason-${tx.id}`} value={reason} maxLength={200} onChange={(e) => setReason(e.target.value)} />
          </Field>
          <p className="text-[0.8125rem]">The reversal fails if the member has already used the credits, so no balance can go negative.</p>
        </ConfirmationDialog>
      )}
    </>
  );
}

export function SettleDrawButton({ drawId, settled }: { drawId: string; settled: boolean }) {
  const { busy, message, run } = useAction();
  return (
    <div className="space-y-2">
      <Button size="sm" variant={settled ? "outline" : "gold"} disabled={busy}
        onClick={() => run(async () => {
          const s = await settleDraw(drawId);
          return s ? `Settlement ${s.status}. Allocated ${credits(s.allocated)} credits.` : "Nothing to settle for this draw.";
        })}>
        <HandCoins className="size-4" />{busy ? "Settling…" : settled ? "Re-run settlement check" : "Run settlement"}
      </Button>
      <p className="text-[0.8125rem] text-mist">Idempotent. Already-posted journals are skipped, so re-running never double-credits.</p>
      {message && <FormStatus tone={message.tone} message={message.text} />}
    </div>
  );
}

export function SimulateDepositForm({ assets }: { assets: Array<{ key: string; symbol: string; network: string }> }) {
  const { busy, message, run } = useAction();
  const [form, setForm] = useState({ userId: "", asset: assets[0]?.key ?? "", amount: "0.01" });
  return (
    <section className="rounded-xl border border-accent-2/30 bg-accent-2/5 p-5">
      <h2 className="flex items-center gap-2 text-lg font-bold"><Zap className="size-4 text-accent-2" />Simulated crypto transfer (development only)</h2>
      <p className="mt-1 text-sm text-mist">Creates a pending transfer flagged as simulated. Refused by the server in production. No blockchain or provider is contacted.</p>
      <div className="mt-4 grid gap-4 md:grid-cols-3">
        <Field label="Member user ID" htmlFor="sim-user"><TextInput id="sim-user" value={form.userId} onChange={(e) => setForm({ ...form, userId: e.target.value.trim() })} /></Field>
        <Field label="Asset" htmlFor="sim-asset">
          <SelectInput id="sim-asset" value={form.asset} onChange={(e) => setForm({ ...form, asset: e.target.value })}>
            {assets.map((a) => <option key={a.key} value={a.key}>{a.symbol}, {a.network}</option>)}
          </SelectInput>
        </Field>
        <Field label="Amount" htmlFor="sim-amount"><TextInput id="sim-amount" inputMode="decimal" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></Field>
      </div>
      <div className="mt-4 flex items-center justify-end gap-3">
        {message && <FormStatus tone={message.tone} message={message.text} className="mr-auto" />}
        <Button disabled={busy || !/^[a-f0-9]{24}$/i.test(form.userId)}
          onClick={() => run(async () => { const t = await simulateDeposit(form); return `Pending simulated transfer ${t.reference} created.`; })}>
          Create simulated transfer
        </Button>
      </div>
    </section>
  );
}

export function ConfirmTransferButton({ id, required, current }: { id: string; required: number; current: number }) {
  const { busy, message, run } = useAction();
  return (
    <div className="flex flex-col items-end gap-1">
      <Button size="xs" variant="outline" disabled={busy}
        onClick={() => run(async () => {
          const t = await confirmTransfer(id, Math.min(required, current + Math.max(1, Math.ceil(required / 3))));
          return t.status === "confirmed" ? "Confirmed and credited." : `${t.confirmations}/${t.requiredConfirmations} confirmations.`;
        })}>
        <CheckCircle2 className="size-3.5" />Add confirmations
      </Button>
      {message && <span className={message.tone === "error" ? "text-[0.8125rem] text-rose" : "text-[0.8125rem] text-accent"}>{message.text}</span>}
    </div>
  );
}
