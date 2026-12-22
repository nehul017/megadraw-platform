"use client";

import { EyeOff, HeartHandshake, Monitor } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, SelectInput } from "@/components/ui/field";
import { FormStatus } from "@/features/auth/form-status";
import { ApiError } from "@/services/api-error";
import { pauseParticipation, savePreferences, type MemberPreferences } from "@/services/me";

const options = [
  { name: "hideContactDetails", icon: EyeOff, title: "Privacy", label: "Hide email and mobile number on the dashboard overview." },
  { name: "reduceMotion", icon: Monitor, title: "Appearance", label: "Reduce animations and transitions across the member dashboard." },
] as const;

export function PreferenceForm(props: Pick<MemberPreferences, "hideContactDetails" | "reduceMotion">) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState<{ tone: "error" | "success"; message: string }>();

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setPending(true);
    setStatus(undefined);
    try {
      await savePreferences({
        hideContactDetails: data.has("hideContactDetails"),
        reduceMotion: data.has("reduceMotion"),
      });
      setStatus({ tone: "success", message: "Preferences saved." });
      router.refresh();
    } catch (error) {
      setStatus({ tone: "error", message: error instanceof ApiError ? error.message : "Could not save preferences." });
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} onChange={() => setStatus(undefined)} className="rounded-xl border border-line bg-surface px-5 pb-5 sm:px-6">
      {options.map(({ name, title, label, icon: Icon }) => (
        <section key={name} className="py-5 first:border-b">
          <h2 className="flex items-center gap-3 font-semibold"><Icon size={18} className="text-mist" />{title}</h2>
          <label className="mt-3 flex cursor-pointer items-start gap-3 text-sm text-mist">
            <input type="checkbox" name={name} defaultChecked={props[name]} disabled={pending}
              className="mt-0.5 size-4 shrink-0 accent-accent" />
            {label}
          </label>
        </section>
      ))}
      {status && <FormStatus {...status} className="mb-4" />}
      <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save preferences"}</Button>
    </form>
  );
}

export function ParticipationBreak({ pausedUntil }: { pausedUntil: string | null }) {
  const router = useRouter();
  const [until, setUntil] = useState(pausedUntil);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [confirmed, setConfirmed] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!confirmed || pending || until) return;
    const data = new FormData(event.currentTarget);
    setPending(true);
    setError("");
    try {
      setUntil(await pauseParticipation(Number(data.get("days"))));
      router.refresh();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not confirm the break. Refresh the page to check its status.");
    } finally {
      setPending(false);
    }
  }

  return (
    <section id="participation" className="rounded-xl border border-gold/25 bg-surface p-5 sm:p-6">
      <h2 className="flex items-center gap-3 font-semibold">
        <HeartHandshake size={19} className="shrink-0 text-gold" /> Responsible participation
      </h2>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-mist">
        Self-exclusion blocks new table entries. Existing entries stay in place, and you can still sign in, view results and contact support.{" "}
        <Link href="/responsible-gaming" className="text-accent hover:underline">Learn more</Link>
      </p>
      {until ? (
        <FormStatus tone="info" className="mt-5" message={`Self-exclusion active until ${new Date(until).toUTCString()}. This break cannot be ended early.`} />
      ) : (
        <form onSubmit={submit} className="mt-5 space-y-4">
          <div className="max-w-xs">
            <Field htmlFor="days" label="Self-exclusion period">
              <SelectInput id="days" name="days" disabled={pending} onChange={() => setConfirmed(false)}>
                <option value="1">24 hours</option>
                <option value="7">7 days</option>
                <option value="30">30 days</option>
                <option value="90">90 days</option>
              </SelectInput>
            </Field>
          </div>
          <label className="flex cursor-pointer items-start gap-3 text-sm">
            <input type="checkbox" required disabled={pending} checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)}
              className="mt-0.5 size-4 shrink-0 accent-accent" />
            I understand this starts immediately and cannot be ended early.
          </label>
          {error && <FormStatus tone="error" message={error} />}
          <Button type="submit" variant="danger" disabled={!confirmed || pending}>
            {pending ? "Starting break…" : "Start self-exclusion"}
          </Button>
        </form>
      )}
    </section>
  );
}
