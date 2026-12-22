"use client";

import { useState } from "react";
import { Headset, RefreshCw, Send, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, SelectInput, TextArea } from "@/components/ui/field";
import { FormStatus } from "@/features/auth/form-status";
import {
  getTicket, reply, statuses, supportError, topics, updateStatus,
  type Receipt, type Ticket, type TicketStatus,
} from "@/services/support";
import { TicketBadge, TicketTime } from "./ticket-meta";

export function TicketThread({ initial, staff = false, receipt }: {
  initial: Ticket; staff?: boolean; receipt?: Receipt;
}) {
  const [ticket, setTicket] = useState(initial);
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState(ticket.status);
  const [pending, setPending] = useState("");
  const [error, setError] = useState("");
  const { reference, requester } = ticket;

  async function perform(action: "refresh" | "reply" | "status") {
    if (pending) return;
    setPending(action);
    setError("");
    try {
      const result = action === "status" ? await updateStatus(reference, status)
        : action === "reply" ? await reply(staff, reference, message, receipt)
        : await getTicket(staff, reference, receipt);
      setTicket(result.ticket);
      setStatus(result.ticket.status);
      if (action === "reply") setMessage("");
    } catch (err) {
      setError(supportError(err));
    } finally {
      setPending("");
    }
  }

  return (
    <article aria-busy={!!pending} className="min-w-0 space-y-5 [overflow-wrap:anywhere]">
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm font-semibold text-mist">{reference}</span>
          <TicketBadge status={ticket.status} />
          <Button variant="ghost" size="sm" className="ml-auto" disabled={!!pending} onClick={() => perform("refresh")}>
            <RefreshCw className={`size-4 ${pending === "refresh" ? "animate-spin" : ""}`} aria-hidden />
            Refresh
          </Button>
        </div>
        <h2 className="font-display text-2xl font-semibold text-paper">{ticket.subject}</h2>
        <p className="text-sm text-mist">{topics[ticket.topic]} · Updated <TicketTime date={ticket.updatedAt} /></p>
        {staff && (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-line bg-ink-2 p-4">
            <div className="min-w-0 text-sm">
              <p className="mb-1 text-xs font-medium text-gold">{ticket.source === "guest" ? "Guest · Unverified email" : "Member"}</p>
              <p>{requester?.name ?? "Unavailable account"}</p>
              <p className="text-mist">{requester?.email}</p>
            </div>
            <div className="flex max-w-full flex-wrap items-center gap-2">
              <SelectInput aria-label="Ticket status" className="max-w-44" value={status} disabled={!!pending}
                onChange={(event) => setStatus(event.target.value as TicketStatus)}>
                {Object.entries(statuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </SelectInput>
              <Button variant="secondary" disabled={!!pending || ticket.status === status} onClick={() => perform("status")}>
                {pending === "status" ? "Saving…" : "Save status"}
              </Button>
            </div>
          </div>
        )}
      </header>
      <ol className="space-y-3" aria-label="Conversation" aria-live="polite">
        {ticket.messages.map((entry, index) => {
          const fromStaff = entry.author === "staff";
          const Icon = fromStaff ? Headset : UserRound;
          return (
            <li key={`${entry.createdAt}-${index}`} className={fromStaff
              ? "rounded-xl border border-accent/20 bg-accent/5 p-4"
              : "rounded-xl border border-line bg-ink-2 p-4"}>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <span className={`flex items-center gap-2 text-sm font-semibold ${fromStaff ? "text-accent" : "text-paper"}`}>
                  <Icon className="size-4" aria-hidden />
                  {fromStaff ? "MegaDraw Support" : staff ? requester?.name ?? "Requester" : "You"}
                </span>
                <TicketTime date={entry.createdAt} />
              </div>
              <p className="text-sm leading-6 whitespace-pre-wrap text-paper/90">{entry.message}</p>
            </li>
          );
        })}
      </ol>
      {error && <FormStatus tone="error" message={error} />}
      {ticket.canReply ? (
        <form method="post" className="space-y-3" onSubmit={(event) => { event.preventDefault(); void perform("reply"); }}>
          <Field htmlFor="reply" label="Reply" hint={staff ? "Visible to the requester. Sending sets the status to Answered." : "Do not share passwords, codes or payment details."}>
            <TextArea id="reply" value={message} onChange={(event) => setMessage(event.target.value)}
              placeholder="Write a reply…" maxLength={4000} required disabled={!!pending} />
          </Field>
          <Button type="submit" disabled={!!pending || !message.trim()}>
            <Send className="size-4" aria-hidden />{pending === "reply" ? "Sending…" : "Send reply"}
          </Button>
        </form>
      ) : <p className="text-sm text-mist">{ticket.status === "closed" ? "This ticket is closed." : "This conversation has reached its message limit."}</p>}
    </article>
  );
}
