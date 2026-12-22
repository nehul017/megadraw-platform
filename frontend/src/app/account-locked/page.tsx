import { ButtonLink } from "@/components/ui/button";
import { AuthShell } from "@/features/auth/auth-shell";

export const metadata = { title: "Account locked" };

export default function AccountLockedPage() {
  return (
    <AuthShell title="Account locked" subtitle="After five unsuccessful attempts, sign-in pauses for 15 minutes. You can reset your password to regain access sooner.">
      <div className="space-y-4">
        <ButtonLink href="/forgot-password" className="w-full">Reset password</ButtonLink>
        <p className="text-[0.9375rem] text-mist">If your account was suspended, contact support. A password reset won’t lift a suspension.</p>
        <div className="flex flex-wrap gap-2">
          <ButtonLink href="/contact" variant="secondary">Contact support</ButtonLink>
          <ButtonLink href="/login" variant="ghost">Back to sign in</ButtonLink>
        </div>
      </div>
    </AuthShell>
  );
}
