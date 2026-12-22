import type { PublicUser } from "@/types/auth";

/** Set by the proxy on the pages meant for visitors only: the homepage, sign-in and sign-up. */
export const entranceHeader = "x-entrance";

/** Where someone who is already signed in goes instead of a visitors-only page. */
export function memberDestination(user: PublicUser, entrance: string) {
  return user.role === "user" || entrance === "/" ? "/lobby" : "/admin";
}
