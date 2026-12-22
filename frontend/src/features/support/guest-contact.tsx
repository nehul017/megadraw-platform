"use client";

import { useState } from "react";
import { ArrowLeft, CheckCircle2, KeyRound, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, TextInput } from "@/components/ui/field";
import { FormStatus } from "@/features/auth/form-status";
import { getTicket, supportError, type Receipt, type Ticket } from "@/services/support";
import { TicketForm } from "./ticket-form";
import { TicketThread } from "./ticket-thread";

export function GuestContact() {
  const [lookup, setLookup] = useState(false);
  const [created, setCreated] = useState<Receipt>();
  const [thread, setThread] = useState<{ ticket: Ticket; receipt: Receipt }>();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function open(receipt: Receipt) {
    if (pending) return;
    setPending(true);
    setError("");
    try {
      const { ticket } = await getTicket(false, receipt.reference, receipt);
      setThread({ ticket, receipt });
    } catch (err) {
      setError(supportError(err));
    } finally {
      setPending(false);
    }
  }

  if (thread) {
    return (
      <>
        <Button variant="ghost" className="mb-4" onClick={() => { setThread(undefined); setLookup(!created); }}>
          <ArrowLeft className="size-4" aria-hidden />{created ? "Back to receipt" : "Close ticket view"}
        </Button>
        <TicketThread initial={thread.ticket} receipt={thread.receipt} />
      </>
    );
  }

  if (created) {
    return (
      <section className="space-y-5" role="status">
        <CheckCircle2 className="size-9 text-gold-bright" aria-hidden />
        <h2 className="font-display text-2xl font-semibold">Message received</h2>
        <p className="text-base leading-7 text-mist">
          Save both values before leaving. Return to Contact → Check a ticket to read replies.
          Anyone with both can access the conversation, and we can’t recover the key.
        </p>
        <dl className="space-y-4 rounded-xl border border-line bg-ink-2 p-4">
          <div><dt className="text-sm text-mist">Reference</dt><dd className="mt-1 font-semibold text-gold-bright select-all">{created.reference}</dd></div>
          <div><dt className="text-sm text-mist">Private access key</dt><dd className="mt-1 font-mono text-sm break-all select-all">{created.accessKey}</dd></div>
        </dl>
        {error && <FormStatus tone="error" message={error} />}
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => open(created)} disabled={pending}>{pending ? "Opening…" : "View conversation"}</Button>
          <Button variant="outline" disabled={pending} onClick={() => {
            setCreated(undefined);
            setError("");
            setLookup(true);
          }}>Clear receipt</Button>
        </div>
      </section>
    );
  }

  return (
    <>
      <div className="mb-6 grid grid-cols-2 gap-1 rounded-xl border border-line bg-ink-2 p-1">
        {[false, true].map((check) => {
          const Icon = check ? KeyRound : MessageCircle;
          return (
            <button key={String(check)} type="button" aria-pressed={lookup === check} disabled={pending}
              onClick={() => { setLookup(check); setError(""); }}
              className="flex min-h-11 items-center justify-center gap-2 rounded-lg px-2 text-sm font-medium text-mist transition hover:text-paper aria-pressed:bg-surface-2 aria-pressed:text-paper">
              <Icon className="hidden size-4 sm:block" aria-hidden />{check ? "Check a ticket" : "New message"}
            </button>
          );
        })}
      </div>
      <div hidden={lookup}><TicketForm onReceipt={setCreated} /></div>
      {lookup && (
        <form method="post" autoComplete="off" className="space-y-5" onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          void open({ reference: String(data.get("reference")).trim(), accessKey: String(data.get("accessKey")).trim() });
        }}>
          <Field htmlFor="reference" label="Ticket reference">
            <TextInput id="reference" name="reference" placeholder="MD-…" required maxLength={15} />
          </Field>
          <Field htmlFor="accessKey" label="Private access key" hint="Enter the key shown when you sent your message.">
            <TextInput id="accessKey" name="accessKey" type="password" required minLength={32} maxLength={32} autoComplete="off" />
          </Field>
          {error && <FormStatus tone="error" message={error} />}
          <Button type="submit" disabled={pending}>{pending ? "Opening…" : "View conversation"}</Button>
        </form>
      )}
    </>
  );
}
