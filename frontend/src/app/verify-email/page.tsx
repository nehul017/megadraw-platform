import { Suspense } from "react";
import { AuthShell } from "@/features/auth/auth-shell";
import { VerifyPanel } from "@/features/auth/verify-panel";
import { getCurrentUser } from "@/services/auth";

export const metadata = {
  title: "Verify email",
  referrer: "no-referrer",
  robots: { index: false, follow: false },
};

type Props = { searchParams: Promise<{ token?: string }> };

async function Verification({ searchParams }: Props) {
  const [{ token }, user] = await Promise.all([searchParams, getCurrentUser()]);
  return <VerifyPanel token={typeof token === "string" ? token : ""} signedIn={Boolean(user)} verified={Boolean(user?.emailVerified)} />;
}

export default function VerifyEmailPage(props: Props) {
  return (
    <AuthShell
      title="Verify your email"
      subtitle="Open the link in your MegaDraw email to confirm your address. The link expires after 24 hours."
    >
      <Suspense fallback={<p role="status">Checking your account…</p>}>
        <Verification {...props} />
      </Suspense>
    </AuthShell>
  );
}
