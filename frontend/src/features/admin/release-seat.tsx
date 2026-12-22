"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { TextArea } from "@/components/ui/field";
import { releaseSuspendedSeat } from "@/services/admin";
import { ApiError } from "@/services/api-error";

export function ReleaseSeat({
  table,
  participant,
  name,
}: {
  table: string;
  participant: string;
  name: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const reason = String(new FormData(event.currentTarget).get("reason")).trim();
    setBusy(true);
    try {
      await releaseSuspendedSeat(table, participant, reason);
      setOpen(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not release this seat.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => {
          setError("");
          setOpen(true);
        }}
      >
        Release seat
      </Button>
      {open && (
        <Dialog title="Release suspended member’s seat?" onClose={() => setOpen(false)}>
          <form onSubmit={submit} className="space-y-4">
            <p className="text-sm text-mist">
              This will withdraw {name} from this table and notify them. Your reason will
              appear in the audit log.
            </p>
            <label className="block text-sm">
              Reason
              <TextArea
                name="reason"
                className="mt-2"
                required
                minLength={3}
                maxLength={240}
              />
            </label>
            {error && (
              <p role="alert" className="text-sm text-rose">
                {error}
              </p>
            )}
            <Button type="submit" disabled={busy} variant="danger">
              {busy ? "Releasing…" : "Confirm release"}
            </Button>
          </form>
        </Dialog>
      )}
    </>
  );
}
