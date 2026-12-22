"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, SelectInput, TextInput } from "@/components/ui/field";
import { FormStatus } from "@/features/auth/form-status";
import { ApiError } from "@/services/api-error";
import { updateProfile } from "@/services/me";
import type { PublicUser } from "@/types/auth";

const colors: Array<{ value: "emerald" | "violet" | "gold" | "slate" | "sky"; label: string }> = [
  { value: "emerald", label: "Emerald" },
  { value: "violet", label: "Violet" },
  { value: "gold", label: "Gold" },
  { value: "sky", label: "Sky" },
  { value: "slate", label: "Slate" },
];

export function ProfileForm({ user, mobileVerified }: { user: PublicUser; mobileVerified: boolean }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [pending, setPending] = useState(false);

  const [mobile, setMobile] = useState(user.mobileNumber);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setPending(true);
    const form = new FormData(event.currentTarget);
    const payload = {
      fullName: String(form.get("fullName") ?? ""),
      username: String(form.get("username") ?? "").trim() || undefined,
      mobileNumber: String(form.get("mobileNumber") ?? ""),
      avatarColor: (form.get("avatarColor") as "emerald" | "violet" | "gold" | "slate" | "sky") ?? undefined,
    };

    try {
      await updateProfile(payload);
      setSuccess("Profile updated.");
      router.refresh();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Failed to update profile.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="rounded-xl border border-line bg-surface p-5 sm:p-6">
      <h2 className="mb-4 font-semibold">Personal details</h2>
      <div className="grid gap-5 md:grid-cols-2">
        <Field label="Full name" htmlFor="fullName">
          <TextInput id="fullName" name="fullName" autoComplete="name" minLength={2} maxLength={120} defaultValue={user.fullName} required />
        </Field>
        <Field label="Username" htmlFor="username" hint="Letters, numbers, _ . -">
          <TextInput id="username" name="username" minLength={3} maxLength={40}
            required={Boolean(user.username)} autoComplete="username" defaultValue={user.username ?? ""} />
        </Field>
        <Field label="Email" htmlFor="email" hint={user.emailVerified ? "Email verified" : "Email not verified"}>
          <TextInput id="email" value={user.email} disabled />
        </Field>
        <Field label="Mobile number" htmlFor="mobileNumber"
          hint={mobileVerified && mobile === user.mobileNumber ? "Mobile verified" : "Mobile not verified. SMS verification is unavailable."}>
          <TextInput id="mobileNumber" name="mobileNumber" type="tel" autoComplete="tel"
            minLength={8} maxLength={20} value={mobile} onChange={(e) => setMobile(e.target.value)} required />
        </Field>
        <Field label="Avatar accent" htmlFor="avatarColor">
          <SelectInput id="avatarColor" name="avatarColor" defaultValue={user.avatarColor ?? "emerald"}>
            {colors.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </SelectInput>
        </Field>
      </div>

      {error ? <FormStatus tone="error" message={error} className="mt-5" /> : null}
      {success ? <FormStatus tone="success" message={success} className="mt-5" /> : null}

      <div className="mt-6 flex justify-end">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save changes"}
        </Button>
      </div>
    </form>
  );
}
