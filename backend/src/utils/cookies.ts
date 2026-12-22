import type { CookieOptions, Response } from "express";
import { env, isProduction } from "../config/env";

const baseCookie: CookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: "lax",
  path: "/",
};

export function setSessionCookie(res: Response, token: string, maxAgeMs: number) {
  res.cookie(env.COOKIE_NAME, token, {
    ...baseCookie,
    maxAge: maxAgeMs,
  });
}

export function setRefreshCookie(res: Response, token: string, maxAgeMs: number) {
  res.cookie(env.REFRESH_COOKIE_NAME, token, { ...baseCookie, maxAge: maxAgeMs });
}

export function setCsrfCookie(res: Response, token: string, maxAgeMs: number) {
  res.cookie(env.CSRF_COOKIE_NAME, token, {
    httpOnly: false,
    secure: isProduction,
    sameSite: "lax",
    path: "/",
    maxAge: maxAgeMs,
  });
}

export function clearAuthCookies(res: Response) {
  res.clearCookie(env.COOKIE_NAME, { ...baseCookie });
  res.clearCookie(env.REFRESH_COOKIE_NAME, { ...baseCookie });
  res.clearCookie(env.CSRF_COOKIE_NAME, {
    httpOnly: false,
    secure: isProduction,
    sameSite: "lax",
    path: "/",
  });
}
