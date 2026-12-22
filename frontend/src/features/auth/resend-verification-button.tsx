"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { FormStatus } from "@/features/auth/form-status";
import { ApiError } from "@/services/api-error";
import { resendVerification } from "@/services/auth";

export function ResendVerificationButton() {
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onClick() {
    setPending(true);
    setError("");
    setMessage("");
    try {
      const result = await resendVerification();
      setMessage(result);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Unable to resend.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-3">
      {error ? <FormStatus tone="error" message={error} /> : null}
      {message ? <FormStatus tone="ok" message={message} /> : null}
      <Button type="button" variant="secondary" onClick={onClick} disabled={pending}>
        {pending ? "Sending…" : "Resend verification email"}
      </Button>
    </div>
  );
}
