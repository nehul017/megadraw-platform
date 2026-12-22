"use client";

import Link from "next/link";
import { useState } from "react";
import { AccountForm } from "./account-form";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, SelectInput, TextInput } from "@/components/ui/field";
import { FormStatus } from "@/features/auth/form-status";
import { PasswordField } from "@/features/auth/password-field";
import { ApiError } from "@/services/api-error";
import { registerAccount } from "@/services/auth";
import type { SignupPolicy } from "@/types/auth";

export function SignupForm({ policy, countries }: {
  policy: SignupPolicy;
  countries: { code: string; name: string }[];
}) {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setPending(true);
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password") ?? "");
    const confirmPassword = String(form.get("confirmPassword") ?? "");

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      setPending(false);
      return;
    }

    try {
      await registerAccount({
        fullName: String(form.get("fullName") ?? ""),
        username: String(form.get("username") ?? "").trim() || undefined,
        email: String(form.get("email") ?? ""),
        mobileNumber: String(form.get("mobileNumber") ?? ""),
        password,
        confirmPassword,
        termsAccepted: form.get("termsAccepted") === "on",
        ageConfirmed: form.get("ageConfirmed") === "on",
        confirmedMinAge: policy.minAge,
        jurisdiction: String(form.get("jurisdiction") ?? ""),
      });
      window.location.replace(policy.requireEmailVerification ? "/verify-email" : "/dashboard");
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Unable to create the account.");
    } finally {
      setPending(false);
    }
  }

  return (
    <AccountForm className="space-y-4" onSubmit={onSubmit}>
      {error ? <FormStatus tone="error" message={error} /> : null}
      <div className="grid gap-x-3 gap-y-2.5 sm:grid-cols-2">
        <Field label="Full name" htmlFor="fullName">
          <TextInput id="fullName" name="fullName" autoComplete="name" minLength={2} maxLength={120} required />
        </Field>
        <Field label="Username (optional)" htmlFor="username">
          <TextInput id="username" name="username" autoComplete="username" minLength={3} maxLength={40} />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Email address" htmlFor="email">
            <TextInput id="email" name="email" type="email" autoComplete="email" maxLength={254} required />
          </Field>
        </div>
        <Field label="Mobile number" htmlFor="mobileNumber">
          <TextInput id="mobileNumber" name="mobileNumber" type="tel" autoComplete="tel" minLength={8} maxLength={20} required />
        </Field>
        <Field label="Country or region" htmlFor="jurisdiction">
          <SelectInput id="jurisdiction" name="jurisdiction" autoComplete="country" defaultValue="" required>
            <option disabled value="">Select country</option>
            {countries.map(({ code, name }) => <option key={code} value={code}>{name}</option>)}
          </SelectInput>
        </Field>
        <PasswordField id="password" name="password" label="Password" autoComplete="new-password" />
        <PasswordField id="confirmPassword" name="confirmPassword" label="Confirm password" autoComplete="new-password" />
        <p className="text-xs text-mist sm:col-span-2">Use 8–72 characters, including a letter and a number.</p>
      </div>
      <div className="space-y-2.5 text-sm text-mist">
        <label className="flex items-start gap-2.5">
          <input type="checkbox" name="ageConfirmed" required className="mt-0.5 size-4 shrink-0 accent-accent" />
          I’m at least {policy.minAge} and can participate where I live.
        </label>
        <label className="flex items-start gap-2.5">
          <input type="checkbox" name="termsAccepted" required className="mt-0.5 size-4 shrink-0 accent-accent" />
          <span>I accept the <Link href="/terms" className="text-accent hover:underline">Terms</Link> and <Link href="/privacy" className="text-accent hover:underline">Privacy Policy</Link>.</span>
        </label>
      </div>
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Creating account…" : "Create account"} <ArrowRight size={17} aria-hidden="true" />
      </Button>
      <p className="text-center text-sm text-mist">
        Already registered?{" "}
        <Link href="/login" className="text-accent hover:underline">
          Sign in
        </Link>
      </p>
    </AccountForm>
  );
}
