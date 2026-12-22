import { Suspense } from "react";
import Link from "next/link";
import { AuthShell } from "@/features/auth/auth-shell";
import { SignupForm } from "@/features/auth/signup-form";
import { GuestOnly } from "@/features/auth/guest-only";
import { FormStatus } from "@/features/auth/form-status";
import { getSignupPolicy } from "@/services/auth";

export const metadata = {
  title: "Sign Up",
};

async function Registration() {
  const policy = await getSignupPolicy().catch(() => null);
  if (!policy?.allowSignups || !policy.jurisdictions.length) {
    return (
      <div className="space-y-4">
        <FormStatus tone="info" message={policy ? "Registration is currently closed." : "We couldn’t check eligibility. Please try again shortly."} />
        <Link href="/login" className="inline-block font-bold text-gold-bright">Sign in to an existing account</Link>
      </div>
    );
  }
  // Node and browser ICU releases can use different names or sort orders.
  // Serialize one canonical list so hydration never replaces user input.
  const names = new Intl.DisplayNames(["en"], { type: "region" });
  const countries = policy.jurisdictions
    .map((code) => ({ code, name: names.of(code) || code }))
    .sort((a, b) => a.name.localeCompare(b.name, "en"));
  return <SignupForm policy={policy} countries={countries} />;
}

export default function SignupPage() {
  return (
    <AuthShell
      title="Create your account"
      subtitle="Save your entries and follow the draws you join."
    >
      <Suspense fallback={<p role="status" className="text-[0.9375rem] text-mist">Checking eligibility…</p>}>
        <GuestOnly><Registration /></GuestOnly>
      </Suspense>
    </AuthShell>
  );
}
