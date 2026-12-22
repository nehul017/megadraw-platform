"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, TextInput } from "@/components/ui/field";
import { FormStatus } from "@/features/auth/form-status";
import { ApiError } from "@/services/api-error";
import { forgotPassword } from "@/services/auth";
import { AccountForm } from "./account-form";

export function ForgotForm() {
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setPending(true);
    const form = new FormData(event.currentTarget);

    try {
      const result = await forgotPassword(String(form.get("email") ?? ""));
      setMessage(result);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Unable to send a reset link.");
    } finally {
      setPending(false);
    }
  }

  return (
    <AccountForm className="space-y-5" onSubmit={onSubmit}>
      {error ? <FormStatus tone="error" message={error} /> : null}
      {message ? <FormStatus tone="ok" message={message} /> : null}
      <Field label="Email address" htmlFor="email">
        <TextInput id="email" name="email" type="email" autoComplete="email" required />
      </Field>
      <Button type="submit" size="xl" className="w-full" disabled={pending}>
        {pending ? "Sending…" : "Send reset link"}
      </Button>
      <p className="text-center text-[0.9375rem] text-mist">
        <Link href="/login" className="text-paper hover:text-accent">
          Back to login
        </Link>
      </p>
    </AccountForm>
  );
}
