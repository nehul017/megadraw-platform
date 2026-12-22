import { ApiError } from "./api-error";
import { accessCookie, csrfCookie, getApiBaseUrl } from "./auth-config";

export { ApiError, getApiBaseUrl };

let csrfPending: Promise<string> | undefined;
let refreshPending: Promise<Response> | undefined;

function readBrowserCsrf() {
  const value = document.cookie
    .split("; ")
    .find((part) => part.startsWith(`${csrfCookie}=`))
    ?.slice(csrfCookie.length + 1);
  return value && /^[a-f0-9]{48}$/.test(value) ? value : undefined;
}

export async function browserCsrf() {
  if (typeof document === "undefined") return;
  const existing = readBrowserCsrf();
  if (existing) return existing;
  csrfPending ??= apiRequest<{ data: { csrfToken: string } }>("/auth/csrf")
    .then(({ data }) => data.csrfToken)
    .finally(() => { csrfPending = undefined; });
  return csrfPending;
}

async function renew() {
  const csrf = await browserCsrf();
  refreshPending ??= fetch(`${getApiBaseUrl()}/auth/refresh`, {
    credentials: "include",
    method: "POST",
    cache: "no-store",
    headers: { "x-csrf-token": csrf ?? "" },
  }).finally(() => { refreshPending = undefined; });
  return refreshPending;
}

async function cookieHeader() {
  if (typeof window !== "undefined") {
    return undefined;
  }

  const { cookies } = await import("next/headers");
  const store = await cookies();
  const token = store.get(accessCookie)?.value;
  return token ? `${accessCookie}=${encodeURIComponent(token)}` : undefined;
}

type ApiRequestInit = RequestInit & {
  session?: boolean;
};

export async function apiRequest<T>(path: string, init?: ApiRequestInit): Promise<T> {
  const { session, ...requestInit } = init ?? {};
  const method = (requestInit.method ?? "GET").toUpperCase();
  const headers = new Headers(requestInit.headers);
  headers.set("Accept", "application/json");
  if (typeof window === "undefined" && process.env.TRUST_EDGE_CLIENT_IP === "1") {
    // Only enable behind an edge that replaces X-Real-IP on every request.
    const { headers: incomingHeaders } = await import("next/headers");
    const { isIP } = await import("node:net");
    const ip = (await incomingHeaders()).get("x-real-ip");
    if (ip && isIP(ip)) headers.set("x-forwarded-for", ip);
  }

  if (requestInit.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const write = method !== "GET" && method !== "HEAD";
  const needsSession = session || write;
  if (needsSession) {
    const forwardedCookies = await cookieHeader();
    if (forwardedCookies) {
      headers.set("cookie", forwardedCookies);
    }
  }

  if (typeof window !== "undefined" && write) {
    const csrf = await browserCsrf();
    if (csrf) {
      headers.set("x-csrf-token", csrf);
    }
  }

  const send = () => fetch(`${getApiBaseUrl()}${path}`, {
    ...requestInit,
    method,
    credentials: "include",
    cache: requestInit.cache ?? "no-store",
    headers,
  });
  let response = await send();
  const protectedRequest = !path.startsWith("/auth/") || path === "/auth/me" || path === "/auth/resend-verification";
  if (typeof window !== "undefined" && needsSession && protectedRequest) {
    if (response.status === 401 && readBrowserCsrf()) {
      const renewed = await renew();
      if (renewed.ok) response = await send();
      else if (renewed.status !== 401) response = renewed.clone();
    }
    if (/^\/(lobby|dashboard|admin)(\/|$)/.test(window.location.pathname)) {
      if (response.status === 401) window.location.replace("/session-expired");
      if (response.status === 423) window.location.replace("/account-locked");
    }
  }

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const failure = payload as { message?: string; errors?: unknown } | null;
    const issue = Array.isArray(failure?.errors) && failure.errors[0]?.message;
    throw new ApiError(
      typeof issue === "string" ? issue : failure?.message ?? `Request failed with status ${response.status}`,
      response.status,
      failure?.errors,
    );
  }

  return payload as T;
}
