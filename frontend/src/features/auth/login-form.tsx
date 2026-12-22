"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, TextInput } from "@/components/ui/field";
import { FormStatus } from "@/features/auth/form-status";
import { PasswordField } from "@/features/auth/password-field";
import { ApiError } from "@/services/api-error";
import { loginAccount } from "@/services/auth";
import { AccountForm } from "./account-form";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next") || "";
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setPending(true);
    const form = new FormData(event.currentTarget);

    try {
      const user = await loginAccount({
        identifier: String(form.get("identifier") ?? ""),
        password: String(form.get("password") ?? ""),
        rememberMe: form.get("rememberMe") === "on",
      });
      const fallback = user.role === "user" ? "/lobby" : "/admin";
      const destination = /^\/(lobby|dashboard|admin|tables|draws|winners|verify-email)([/?#]|$)/.test(next) && !next.includes("\\")
        ? next : fallback;
      window.location.replace(destination);
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 423) {
        router.replace("/account-locked");
        return;
      }
      setError(caught instanceof ApiError ? caught.message : "Unable to sign in.");
    } finally {
      setPending(false);
    }
  }

  return (
    <AccountForm className="space-y-5" onSubmit={onSubmit}>
      {error ? <FormStatus tone="error" message={error} /> : null}
      <Field label="Email or username" htmlFor="identifier">
        <TextInput
          id="identifier"
          name="identifier"
          type="text"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={254}
          placeholder="Enter your email or username"
          required
        />
      </Field>
      <PasswordField
        id="password"
        name="password"
        label="Password"
        autoComplete="current-password"
      />
      <div className="flex items-center justify-between gap-3">
        <label className="flex items-center gap-2 text-mist">
          <input
            type="checkbox"
            name="rememberMe"
            className="size-5 accent-gold"
          />
          Remember me
        </label>
        <Link href="/forgot-password" className="font-bold text-gold-bright hover:underline">
          Forgot password?
        </Link>
      </div>
      <Button type="submit" size="xl" className="w-full" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"} 
      </Button>
      <p className="text-center text-[0.9375rem] text-mist">
        New to MegaDraw?{" "}
        <Link href="/signup" className="font-bold text-gold-bright hover:underline">
          Create an account
        </Link>
      </p>
    </AccountForm>
  );
}
