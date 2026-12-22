import { redirect } from "next/navigation";
import { getCurrentUser } from "@/services/auth";

export async function GuestOnly({ children }: { children: React.ReactNode }) {
  // A stale cookie alone must never redirect a visitor away from sign-in.
  const user = await getCurrentUser();
  if (user) redirect(user.role === "user" ? "/dashboard" : "/admin");
  return children;
}
