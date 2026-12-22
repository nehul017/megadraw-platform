import { Suspense } from "react";
import { AuthShell } from "@/features/auth/auth-shell";
import { GuestOnly } from "@/features/auth/guest-only";
import { LoginForm } from "@/features/auth/login-form";

export const metadata = {
  title: "Login",
};

export default function LoginPage() {
  return (
    <AuthShell scene title="Welcome back" subtitle="Sign in to your MegaDraw account.">
      <Suspense fallback={<p role="status">Loading sign-in…</p>}>
        <GuestOnly><LoginForm /></GuestOnly>
      </Suspense>
    </AuthShell>
  );
}
