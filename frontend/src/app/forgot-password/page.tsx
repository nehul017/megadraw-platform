import { AuthShell } from "@/features/auth/auth-shell";
import { ForgotForm } from "@/features/auth/forgot-form";

export const metadata = {
  title: "Forgot password",
};

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      title="Reset your password"
      subtitle="If an account exists, we will send a reset link to that email."
    >
      <ForgotForm />
    </AuthShell>
  );
}
