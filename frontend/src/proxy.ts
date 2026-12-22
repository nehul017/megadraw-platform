import { createHash } from "node:crypto";
import { isIP } from "node:net";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { accessCookie, csrfCookie, getApiBaseUrl, refreshCookie } from "./services/auth-config";

type Renewal = { status: number; cookies: string[] };
const pending = new Map<string, Promise<Renewal>>();

function renew(request: NextRequest, refresh: string, csrf: string) {
  const origin = process.env.NEXT_PUBLIC_SITE_URL || request.nextUrl.origin;
  const key = createHash("sha256").update(`${origin}:${refresh}:${csrf}`).digest("hex");
  const existing = pending.get(key);
  if (existing) return existing;

  const ip = process.env.TRUST_EDGE_CLIENT_IP === "1" && request.headers.get("x-real-ip");
  const task = fetch(`${getApiBaseUrl()}/auth/refresh`, {
    method: "POST",
    headers: {
      origin: new URL(origin).origin,
      ...(ip && isIP(ip) ? { "x-forwarded-for": ip } : {}),
      cookie: `${refreshCookie}=${refresh}; ${csrfCookie}=${csrf}`,
      "x-csrf-token": csrf,
      "user-agent": request.headers.get("user-agent") || "MegaDraw",
    },
    signal: AbortSignal.timeout(6000),
    redirect: "error",
  }).then(async (response) => {
    await response.body?.cancel();
    return { status: response.status, cookies: response.headers.getSetCookie() };
  }).finally(() => pending.delete(key));
  pending.set(key, task);
  return task;
}

// Expiry is just a scheduling hint. Only the API can authorize a request.
function needsRenewal(access: string | undefined) {
  if (!access) return true;
  try {
    const { exp } = JSON.parse(Buffer.from(access.split(".")[1], "base64url").toString());
    return typeof exp !== "number" || exp * 1000 < Date.now() + 10_000;
  } catch {
    return true;
  }
}

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const guarded = /^\/(dashboard|admin)(\/|$)/.test(pathname);
  const access = request.cookies.get(accessCookie)?.value;
  const refresh = request.cookies.get(refreshCookie)?.value;
  const csrf = request.cookies.get(csrfCookie)?.value;

  function redirect(path: string) {
    const url = new URL(path, request.url);
    if (guarded && path !== "/account-locked") url.searchParams.set("next", pathname + search);
    return NextResponse.redirect(url);
  }

  if (!access && !refresh) return guarded ? redirect("/login") : NextResponse.next();
  if (!needsRenewal(access)) return NextResponse.next();
  if (refresh && csrf && /^[a-f0-9]{64}$/.test(refresh) && /^[a-f0-9]{48}$/.test(csrf)) {
    try {
      const result = await renew(request, refresh, csrf);
      if (result.status === 200) {
        // Server Components read the request; the browser needs the same rotation
        // on the outgoing response, including both original HttpOnly attributes.
        for (const cookie of result.cookies) {
          const [name, value] = cookie.split(";", 1)[0].split("=");
          if (name === accessCookie || name === refreshCookie) request.cookies.set(name, value);
        }
        const response = NextResponse.next({ request: { headers: request.headers } });
        for (const cookie of result.cookies) response.headers.append("set-cookie", cookie);
        response.headers.set("Cache-Control", "private, no-store");
        return response;
      }
      if (guarded && result.status === 423) return redirect("/account-locked");
      if (result.status >= 500 || result.status === 429) return NextResponse.next();
    } catch {
      // Do not invalidate a potentially healthy session on a network failure.
      return NextResponse.next();
    }
  }

  return guarded ? redirect("/session-expired") : NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/admin/:path*", "/tables/:slug", "/verify-email", "/login", "/signup"],
};
