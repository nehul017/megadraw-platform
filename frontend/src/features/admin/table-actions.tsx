"use client";

import { Lock, Unlock } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, TextInput } from "@/components/ui/field";
import { FormStatus } from "@/features/auth/form-status";
import { ApiError } from "@/services/api-error";
import {
  closeAdminRegistration,
  openAdminRegistration,
  cancelAdminTable,
  deleteAdminTable,
} from "@/services/admin";
import { TableBuilder } from "./table-builder";
import type { PublicTable } from "@/types/table";

export function TableActions({ table }: { table: PublicTable }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [pending, setPending] = useState(false);

  const draft = table.status === "draft";
  if (["drawing", "completed", "cancelled"].includes(table.status)) return null;

  async function runAction(action: () => Promise<unknown>, successMsg: string) {
    setPending(true);
    setError("");
    setSuccess("");
    try {
      await action();
      setSuccess(successMsg);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Action failed.");
    } finally {
      setPending(false);
    }
  }

  async function onCancel(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const reason = String(new FormData(event.currentTarget).get("reason") ?? "").trim();
    await runAction(async () => {
      if (draft) {
        await deleteAdminTable(table.id);
        router.replace("/admin/tables");
      } else {
        await cancelAdminTable(table.id, reason);
      }
    }, draft ? "Draft deleted." : "Table cancelled.");
  }

  return (
    <div className="space-y-5">
      {!draft && <div className="rounded-xl border border-line bg-surface p-5">
        <h3 className="text-base font-semibold text-paper">Registration</h3>
        <p className="mt-1 text-sm text-mist">
          Open or close registration without changing the schedule. Both actions are audited.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Button
            variant={table.registrationOpen ? "secondary" : "primary"}
            size="sm"
            disabled={pending || table.registrationOpen}
            onClick={() =>
              runAction(() => openAdminRegistration(table.id), "Registration opened.")
            }
          >
            <Unlock className="h-4 w-4" />
            Open registration
          </Button>
          <Button
            variant={!table.registrationOpen ? "secondary" : "danger"}
            size="sm"
            disabled={pending || table.status === "closed"}
            onClick={() =>
              runAction(() => closeAdminRegistration(table.id), "Registration closed.")
            }
          >
            <Lock className="h-4 w-4" />
            Close registration
          </Button>
        </div>
      </div>}
      {error && <FormStatus tone="error" message={error} />}
      {success && <FormStatus tone="success" message={success} />}
      <TableBuilder key={`${table.id}-${table.configVersion ?? 0}`} table={table} />
      <details className="rounded-xl border border-rose/25 bg-surface p-5">
        <summary className="font-semibold text-rose">{draft ? "Delete draft" : "Cancel table"}</summary>
        <form onSubmit={onCancel} className="mt-3 space-y-3">
          <p className="text-sm text-mist">
            {draft ? "This permanently removes the draft." : "Cancellation ends registration and cancels the scheduled draw. The reason is recorded in the audit log."}
          </p>
          {!draft && (
            <Field label="Cancellation reason" htmlFor="reason">
              <TextInput id="reason" name="reason" minLength={3} maxLength={240} required />
            </Field>
          )}
          <Button type="submit" variant="danger" disabled={pending}>
            {draft ? "Confirm deletion" : "Confirm cancellation"}
          </Button>
        </form>
      </details>
    </div>
  );
}
