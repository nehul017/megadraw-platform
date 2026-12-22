"use client";

import Link from "next/link";
import { useState } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { FormStatus } from "@/features/auth/form-status";
import { PasswordField } from "@/features/auth/password-field";
import { ApiError } from "@/services/api-error";
import { resetPassword } from "@/services/auth";
import { AccountForm } from "./account-form";

export function ResetForm({ token }: { token: string }) {
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setPending(true);
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password") ?? "");
    const confirmPassword = String(form.get("confirmPassword") ?? "");
    if (password !== confirmPassword) {
      setPending(false);
      setError("Passwords do not match.");
      return;
    }

    try {
      const result = await resetPassword({ token, password, confirmPassword });
      setMessage(result);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Unable to reset the password.");
    } finally {
      setPending(false);
    }
  }

  if (!token) {
    return (
      <div className="space-y-4">
        <FormStatus tone="error" message="This reset link is missing a token." />
        <Link href="/forgot-password" className="font-bold text-gold-bright">
          Request a new link
        </Link>
      </div>
    );
  }

  if (message) return (
    <div className="space-y-4">
      <FormStatus tone="ok" message={message} />
      <ButtonLink className="w-full" href="/login">Sign in</ButtonLink>
    </div>
  );

  return (
    <AccountForm className="space-y-5" onSubmit={onSubmit}>
      {error ? <FormStatus tone="error" message={error} /> : null}
      <PasswordField
        id="password"
        name="password"
        label="New password"
        autoComplete="new-password"
      />
      <PasswordField
        id="confirmPassword"
        name="confirmPassword"
        label="Confirm new password"
        autoComplete="new-password"
      />
      <Button type="submit" size="xl" className="w-full" disabled={pending}>
        {pending ? "Updating…" : "Reset password"}
      </Button>
      {error && <Link href="/forgot-password" className="font-bold text-gold-bright">Request a new link</Link>}
    </AccountForm>
  );
}
