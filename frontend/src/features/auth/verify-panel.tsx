"use client";

import { useState } from "react";
import { MailCheck } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/button";
import { ResendVerificationButton } from "./resend-verification-button";
import { FormStatus } from "@/features/auth/form-status";
import { ApiError } from "@/services/api-error";
import { verifyEmail } from "@/services/auth";

export function VerifyPanel({ token, signedIn, verified }: { token: string; signedIn: boolean; verified: boolean }) {
  const [pending, setPending] = useState(false);
  const [complete, setComplete] = useState(!token && verified);
  const [error, setError] = useState("");

  async function confirm() {
    setPending(true);
    try {
      await verifyEmail(token);
      setComplete(true);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Unable to verify your email. Try again.");
    } finally {
      setPending(false);
    }
  }

  if (complete) return (
    <div className="space-y-5">
      <FormStatus tone="success" message="Your email is verified. You can join eligible tables." />
      <ButtonLink className="w-full" href={signedIn ? "/dashboard" : "/login"}>{signedIn ? "Go to dashboard" : "Sign in"}</ButtonLink>
    </div>
  );

  return (
    <div className="space-y-5">
      {error && <FormStatus tone="error" message={error} />}
      {token && (
        <Button className="w-full" onClick={confirm} disabled={pending}>
          <MailCheck size={18} /> {pending ? "Verifying…" : "Verify my email"}
        </Button>
      )}
      {(!token || error) && (
        signedIn ? <ResendVerificationButton /> : <ButtonLink href="/login?next=/verify-email">Sign in to request a new link</ButtonLink>
      )}
      {signedIn && <ButtonLink variant="ghost" href="/dashboard">Continue to dashboard</ButtonLink>}
    </div>
  );
}
