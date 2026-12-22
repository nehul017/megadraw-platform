"use client";

import { LockKeyhole } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, TextInput } from "@/components/ui/field";
import { FormStatus } from "@/features/auth/form-status";
import { ApiError } from "@/services/api-error";
import { updateAdminSettings } from "@/services/admin";
import { ensureCsrf } from "@/services/auth";
import type { PlatformSettings } from "@/types/admin";

const groups = [
  {
    title: "Feature flags",
    id: "features",
    fields: [
      ["maintenanceMode", "Maintenance mode", "Pause signups and table joins."],
      ["allowSignups", "Allow signups", "Accept registrations when maintenance is off."],
    ],
  },
  {
    title: "Notifications",
    id: "notifications",
    fields: [
      [
        "emailNotificationsEnabled",
        "Email notifications",
        "Optional messages only. Account verification and recovery are separate.",
      ],
      [
        "inAppNotificationsEnabled",
        "In-app notifications",
        "Members can still opt out in their preferences.",
      ],
    ],
  },
  {
    title: "Security",
    id: "security",
    fields: [
      [
        "requireEmailVerification",
        "Verify before joining",
        "Require a verified email to participate.",
      ],
      [
        "requireVerifiedStaff",
        "Verify staff email",
        "Require verification to access staff tools.",
      ],
    ],
  },
] as const;

function editableSettings(form: FormData) {
  const text = (key: string) => String(form.get(key) ?? "").trim();
  const codes = (key: string) => [
    ...new Set(
      text(key)
        .toUpperCase()
        .split(",")
        .map((v) => v.trim())
        .filter(Boolean),
    ),
  ];
  return {
    platformName: text("platformName"),
    logoUrl: text("logoUrl"),
    tagline: text("tagline"),
    supportEmail: text("supportEmail"),
    announcement: text("announcement"),
    emailSenderName: text("emailSenderName"),
    emailReplyTo: text("emailReplyTo"),
    maintenanceMode: form.has("maintenanceMode"),
    allowSignups: form.has("allowSignups"),
    emailNotificationsEnabled: form.has("emailNotificationsEnabled"),
    inAppNotificationsEnabled: form.has("inAppNotificationsEnabled"),
    requireEmailVerification: form.has("requireEmailVerification"),
    requireVerifiedStaff: form.has("requireVerifiedStaff"),
    minAge: Number(text("minAge")),
    jurisdictionsAllowed: codes("jurisdictionsAllowed"),
    jurisdictionsBlocked: codes("jurisdictionsBlocked"),
  } satisfies Partial<PlatformSettings>;
}

export function SettingsForm({ initial }: { initial: PlatformSettings }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [pending, setPending] = useState(false);

  async function onSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = editableSettings(new FormData(event.currentTarget));
    const changed = Object.fromEntries(
      Object.entries(values).filter(
        ([key, value]) =>
          JSON.stringify(initial[key as keyof typeof values]) !== JSON.stringify(value),
      ),
    );
    setPending(true);
    setError("");
    setSuccess("");
    try {
      if (!Object.keys(changed).length) {
        setSuccess("No changes to save.");
        return;
      }
      await ensureCsrf();
      await updateAdminSettings(changed);
      setSuccess("Settings saved.");
      router.refresh();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Unable to save settings.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form
      onSubmit={onSave}
      onChange={() => {
        setSuccess("");
        setError("");
      }}
      className="space-y-5"
    >
      <fieldset disabled={pending} className="space-y-5">
        <section className="card-elevated space-y-5 rounded-2xl p-6">
          <h2 className="font-semibold">Brand & general settings</h2>
          <div className="grid gap-5 md:grid-cols-2">
            <Field label="Platform name" htmlFor="platformName">
              <TextInput
                id="platformName"
                name="platformName"
                required
                maxLength={80}
                defaultValue={initial.platformName}
              />
            </Field>
            <Field
              label="Logo URL"
              htmlFor="logoUrl"
              hint="HTTPS only. Leave empty for the default logo."
            >
              <TextInput
                id="logoUrl"
                name="logoUrl"
                type="url"
                pattern="https://.+"
                maxLength={500}
                defaultValue={initial.logoUrl}
              />
            </Field>
            <Field label="Support email" htmlFor="supportEmail" hint="Optional. Displayed publicly on the Contact page.">
              <TextInput
                id="supportEmail"
                name="supportEmail"
                type="email"
                maxLength={254}
                defaultValue={initial.supportEmail}
              />
            </Field>
            <Field label="Tagline" htmlFor="tagline">
              <TextInput
                id="tagline"
                name="tagline"
                maxLength={240}
                defaultValue={initial.tagline}
              />
            </Field>
          </div>
          <Field label="Announcement banner" htmlFor="announcement">
            <TextInput
              id="announcement"
              name="announcement"
              maxLength={400}
              defaultValue={initial.announcement}
            />
          </Field>
        </section>

        <section className="card-elevated space-y-4 rounded-2xl p-6">
          <h2 className="font-semibold">Email identity</h2>
          <p className="text-xs text-mist">
            Mail provider credentials and sending addresses are configured on the server.
          </p>
          <div className="grid gap-5 md:grid-cols-2">
            <Field label="Sender name" htmlFor="emailSenderName">
              <TextInput
                id="emailSenderName"
                name="emailSenderName"
                required
                maxLength={80}
                defaultValue={initial.emailSenderName}
              />
            </Field>
            <Field label="Reply-to address" htmlFor="emailReplyTo">
              <TextInput
                id="emailReplyTo"
                name="emailReplyTo"
                type="email"
                maxLength={254}
                defaultValue={initial.emailReplyTo}
              />
            </Field>
          </div>
        </section>

        {groups.map(({ title, id, fields }) => (
          <section
            id={id}
            key={id}
            className="card-elevated scroll-mt-24 rounded-2xl p-6"
          >
            <h2 className="font-semibold">{title}</h2>
            <div className="mt-2 divide-y divide-line">
              {fields.map(([key, label, hint]) => (
                <label
                  key={key}
                  className="flex cursor-pointer items-center justify-between gap-4 py-3"
                >
                  <span className="text-sm">
                    {label}
                    <span className="mt-1 block text-xs text-mist">{hint}</span>
                  </span>
                  <input
                    type="checkbox"
                    name={key}
                    defaultChecked={initial[key]}
                    className="size-5 shrink-0 accent-accent-2"
                  />
                </label>
              ))}
            </div>
          </section>
        ))}

        <section className="card-elevated space-y-4 rounded-2xl p-6">
          <h2 className="font-semibold">Compliance</h2>
          <div className="grid gap-5 md:grid-cols-2">
            <Field label="Minimum age" htmlFor="minAge">
              <TextInput
                id="minAge"
                type="number"
                name="minAge"
                required
                min={18}
                max={99}
                defaultValue={initial.minAge}
              />
            </Field>
            <Field
              label="Jurisdictions allowed"
              htmlFor="jurisdictionsAllowed"
              hint="Comma-separated ISO codes. Empty = all"
            >
              <TextInput
                id="jurisdictionsAllowed"
                name="jurisdictionsAllowed"
                defaultValue={initial.jurisdictionsAllowed.join(", ")}
              />
            </Field>
            <Field
              label="Jurisdictions blocked"
              htmlFor="jurisdictionsBlocked"
              hint="Comma-separated ISO codes"
            >
              <TextInput
                id="jurisdictionsBlocked"
                name="jurisdictionsBlocked"
                defaultValue={initial.jurisdictionsBlocked.join(", ")}
              />
            </Field>
          </div>
          <p className="rounded-xl border border-accent-2/25 bg-accent-2/10 p-4 text-sm text-paper">
            <LockKeyhole className="mr-2 inline size-4" />
            Free participation only. Paid entry, wallets, deposits, withdrawals, monetary
            prizes, gateways, cash-out and payouts are locked off.
          </p>
        </section>
      </fieldset>

      {error ? <FormStatus tone="error" message={error} /> : null}
      {success ? <FormStatus tone="success" message={success} /> : null}
      <div className="flex justify-end">
        <Button variant="violet" type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save settings"}
        </Button>
      </div>
    </form>
  );
}
