"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { formatDateTime } from "@/lib/format";
import { FormStatus } from "@/features/auth/form-status";
import { ApiError } from "@/services/api-error";
import { joinTable, leaveTable } from "@/services/tables";
import type { PublicTable } from "@/types/table";

export function JoinTableButton({ table, joined, signedIn }: {
  table: PublicTable; joined: boolean; signedIn: boolean;
}) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [confirmJoin, setConfirmJoin] = useState(false);
  const canLeave = table.registrationOpen && ["open", "almost_full", "full"].includes(table.status);
  const full = table.status === "full" || table.currentParticipants >= table.maxParticipants;

  async function changeMembership() {
    setError("");
    try {
      if (joined) await leaveTable(table.slug);
      else await joinTable(table.slug);
      setConfirmJoin(false);
      setConfirmLeave(false);
      startTransition(() => router.refresh());
    } catch (caught) {
      setConfirmJoin(false);
      setError(caught instanceof ApiError ? caught.message : "Could not update your seat. Try again.");
      if (caught instanceof ApiError && [404, 409].includes(caught.status)) router.refresh();
    }
  }

  if (!canLeave || (!joined && full)) {
    return (
      <p className="text-base text-mist">
        {table.status === "upcoming" ? "Joining hasn’t opened yet. Check back soon!"
          : full && canLeave ? "All seats are taken."
            : joined ? "You’re in! Joining has closed, so your seat is locked in for the draw." : "Joining has closed for this table."}
      </p>
    );
  }
  if (!signedIn) {
    return <ButtonLink className="btn-shine w-full" variant="gold" size="2xl" href={`/login?next=/tables/${table.slug}`}>Log in to Join</ButtonLink>;
  }
  return (
    <div className="space-y-3" aria-live="polite">
      {confirmJoin && !joined && <ConfirmDialog title={`Join ${table.name}?`} busy={pending}
        onClose={()=>setConfirmJoin(false)} onConfirm={()=>startTransition(changeMembership)}>
        <p className="text-base leading-relaxed text-mist">Take one free seat. This table has {table.maxParticipants} seats and {table.winnerCount} winners. It costs nothing and there are no cash prizes.</p>
        {table.rules && <p className="mt-3 whitespace-pre-line text-sm">{table.rules}</p>}
        <p className="mt-4 text-lg font-bold text-gold-bright">Draw: {formatDateTime(table.drawScheduledAt)}</p>
      </ConfirmDialog>}
      {joined && (
        <p className="text-base font-bold text-accent">
          {confirmLeave ? "Release your seat? Someone else may take it." : "Your seat is reserved."}
        </p>
      )}
      {error && <FormStatus tone="error" message={error} />}
      <div className="flex flex-wrap gap-2">
        {confirmLeave && <Button variant="secondary" disabled={pending} onClick={() => setConfirmLeave(false)}>Keep seat</Button>}
        <Button
          className={joined ? "grow" : "btn-shine grow"} disabled={pending}
          size={joined ? "lg" : "2xl"}
          variant={joined ? confirmLeave ? "danger" : "outline" : "gold"}
          onClick={!joined ? ()=>setConfirmJoin(true) : !confirmLeave ? () => setConfirmLeave(true) : () => startTransition(changeMembership)}
        >
          {pending ? "Updating…" : joined ? confirmLeave ? "Confirm leave" : "Leave table" : "Join table for free"}
        </Button>
      </div>
    </div>
  );
}
