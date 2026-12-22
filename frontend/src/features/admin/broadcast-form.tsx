"use client";

import { useRef, useState } from "react";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Field, TextArea, TextInput } from "@/components/ui/field";
import { FormStatus } from "@/features/auth/form-status";
import { ApiError } from "@/services/api-error";
import { broadcastAdminNotification } from "@/services/admin";

export function BroadcastForm() {
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [pending, setPending] = useState(false);

  const ref=useRef<HTMLFormElement>(null);
  const [review,setReview]=useState(false);

  async function send() {
    if (!ref.current || pending) return;
    setError("");
    setSuccess("");
    setPending(true);
    const form = new FormData(ref.current);
    const payload = {
      title: String(form.get("title") ?? ""),
      body: String(form.get("body") ?? ""),
      href: String(form.get("href") ?? "") || undefined,
    };
    try {
      const result = await broadcastAdminNotification(payload);
      setSuccess(`Broadcast sent to ${result.sent} users.`);
      ref.current?.reset();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Broadcast failed.");
    } finally {
      setPending(false);
      setReview(false);
    }
  }

  return (
    <><form ref={ref} onSubmit={event=>{event.preventDefault();setReview(true);}} className="card-elevated space-y-5 rounded-2xl p-6">
      <Field label="Title" htmlFor="title">
        <TextInput id="title" name="title" required maxLength={140} />
      </Field>
      <Field label="Body" htmlFor="body">
        <TextArea id="body" name="body" required rows={4} maxLength={600} />
      </Field>
      <Field label="Link (optional)" htmlFor="href" hint="Internal path, e.g. /tables">
        <TextInput id="href" name="href" pattern="/(?!/).*" maxLength={240} placeholder="/tables" />
      </Field>
      {error ? <FormStatus tone="error" message={error} /> : null}
      {success ? <FormStatus tone="success" message={success} /> : null}
      <div className="flex justify-end">
        <Button type="submit" variant="violet" disabled={pending}>
          {pending ? "Broadcasting…" : "Send to all users"}
        </Button>
      </div>
    </form>
    {review&&<ConfirmDialog title="Send announcement?" busy={pending} onConfirm={send} onClose={()=>setReview(false)}>
      This message will be sent to all eligible members. It cannot be recalled.
    </ConfirmDialog>}</>
  );
}
