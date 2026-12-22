import { Suspense } from "react";
import { AuthShell } from "@/features/auth/auth-shell";
import { ResetForm } from "@/features/auth/reset-form";

export const metadata = {
  title: "Reset password",
  referrer: "no-referrer",
  robots: { index: false, follow: false },
};

type Props = { searchParams: Promise<{ token?: string }> };

async function Reset({ searchParams }: Props) {
  const { token } = await searchParams;
  return <ResetForm token={typeof token === "string" ? token : ""} />;
}

export default function ResetPasswordPage(props: Props) {
  return (
    <AuthShell title="Choose a new password" subtitle="Use 8–72 characters, including a letter and a number.">
      <Suspense fallback={<p role="status">Checking your link…</p>}>
        <Reset {...props} />
      </Suspense>
    </AuthShell>
  );
}
