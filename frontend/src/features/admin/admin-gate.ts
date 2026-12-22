import { redirect } from "next/navigation";
import { apiRequest, ApiError } from "@/services/api";
import { getCurrentUser } from "@/services/auth";
import type { PublicUser } from "@/types/auth";
import { canVisitAdmin } from "./admin-sidebar";

const ADMIN_ROLES = new Set(["support", "moderator", "admin", "super_admin"]);

export async function requireAdminUser(returnTo = "/admin"): Promise<PublicUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect(`/login?next=${encodeURIComponent(returnTo)}`);
  }
  if (!ADMIN_ROLES.has(user.role)) {
    redirect("/dashboard");
  }
  if (!user.emailVerified) {
    try {
      await apiRequest("/admin/access", { session: true });
    } catch (error) {
      if (error instanceof ApiError && error.status === 403)
        redirect("/dashboard/security");
      throw error;
    }
  }
  if (!canVisitAdmin(user.role, returnTo)) redirect("/admin");
  return user;
}
