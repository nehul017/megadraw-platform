import { Suspense } from "react";
import { ButtonLink } from "@/components/ui/button";
import { AuthShell } from "@/features/auth/auth-shell";

export const metadata = { title: "Session expired" };

type Props = { searchParams: Promise<{ next?: string }> };

async function Continue({ searchParams }: Props) {
  const { next } = await searchParams;
  const href = typeof next === "string" ? `/login?next=${encodeURIComponent(next)}` : "/login";
  return <ButtonLink href={href} className="w-full">Sign in again</ButtonLink>;
}

export default function SessionExpiredPage(props: Props) {
  return (
    <AuthShell title="Session expired" subtitle="This session has ended. Sign in again to continue where you left off.">
      <Suspense fallback={<ButtonLink href="/login">Sign in again</ButtonLink>}>
        <Continue {...props} />
      </Suspense>
    </AuthShell>
  );
}
