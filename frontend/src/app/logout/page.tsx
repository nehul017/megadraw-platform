import { AuthShell } from "@/features/auth/auth-shell";
import { LogoutConfirm } from "@/features/auth/logout-confirm";

export const metadata = {
  title: "Log out",
};

export default function LogoutPage() {
  return (
    <AuthShell title="End this session?" subtitle="Sign out of MegaDraw on this device.">
      <LogoutConfirm />
    </AuthShell>
  );
}
