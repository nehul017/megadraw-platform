"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Send, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, SelectInput, TextArea, TextInput } from "@/components/ui/field";
import { FormStatus } from "@/features/auth/form-status";
import { submitContact, submitTicket, supportError, topics, type Receipt } from "@/services/support";

export function TicketForm({ onReceipt }: { onReceipt?: (receipt: Receipt) => void }) {
  const router = useRouter();
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const guest = Boolean(onReceipt);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    const form = new FormData(event.currentTarget);
    setSending(true);
    setError("");
    try {
      if (onReceipt) {
        onReceipt(await submitContact(form));
      } else {
        const { ticket } = await submitTicket(form);
        router.replace(`/dashboard/support?ticket=${ticket.reference}`);
      }
    } catch (err) {
      setError(supportError(err));
      setSending(false);
    }
  }

  return (
    <form method="post" onSubmit={submit}>
      <fieldset disabled={sending} className="space-y-5">
        {guest && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" htmlFor="name">
              <TextInput id="name" name="name" autoComplete="name" required minLength={2} maxLength={120} />
            </Field>
            <Field label="Email" htmlFor="email">
              <TextInput id="email" name="email" type="email" autoComplete="email" required maxLength={254} />
            </Field>
          </div>
        )}
        <Field label="Topic" htmlFor="topic">
          <SelectInput id="topic" name="topic" required defaultValue="">
            <option value="" disabled>Choose a topic</option>
            {Object.entries(topics).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </SelectInput>
        </Field>
        <Field label="Subject" htmlFor="subject">
          <TextInput id="subject" name="subject" placeholder="Summarize your question" required minLength={3} maxLength={140} />
        </Field>
        <Field label="Message" htmlFor="message" hint="10–4,000 characters">
          <TextArea id="message" name="message" rows={5} required minLength={10} maxLength={4000}
            placeholder="What happened? Include the table name or draw date if relevant." />
        </Field>
        <p className="flex gap-2 text-sm leading-5 text-mist">
          <ShieldCheck className="size-5 shrink-0 text-gold-bright" aria-hidden />
          Never include passwords, verification codes or payment details.
        </p>
        {error && <FormStatus tone="error" message={error} />}
        <Button type="submit" disabled={sending} className="w-full sm:w-auto">
          <Send className="size-4" aria-hidden />{sending ? "Sending…" : guest ? "Send message" : "Create ticket"}
        </Button>
      </fieldset>
    </form>
  );
}
