import { redirect } from "next/navigation";
import { memberDestination } from "@/services/entrance";
import { currentUser } from "@/services/session";

export async function GuestOnly({ children }: { children: React.ReactNode }) {
  // A stale cookie alone must never redirect a visitor away from sign-in.
  const user = await currentUser();
  if (user) redirect(memberDestination(user, "/login"));
  return children;
}
