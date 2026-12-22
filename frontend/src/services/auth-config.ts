export const accessCookie = process.env.NEXT_PUBLIC_COOKIE_NAME || "aether_session";
export const refreshCookie = process.env.NEXT_PUBLIC_REFRESH_COOKIE_NAME || "aether_refresh";
export const csrfCookie = process.env.NEXT_PUBLIC_CSRF_COOKIE_NAME || "aether_csrf";

export function getApiBaseUrl() {
  const configured = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "");
  if (typeof window === "undefined" && configured?.startsWith("/")) {
    return `${process.env.API_PROXY_TARGET || "http://localhost:5010"}${configured}`;
  }
  return configured || "http://localhost:5010/api/v1";
}
