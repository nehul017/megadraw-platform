import type { NextFunction, Request, Response } from "express";
import { allowedOrigins, env } from "../config/env";
import { AppError } from "../utils/app-error";

const safeMethods = new Set(["GET", "HEAD", "OPTIONS"]);

function requestOrigin(req: Request) {
  const origin = req.get("origin");
  if (origin) {
    return origin;
  }

  const referer = req.get("referer");
  if (!referer) {
    return null;
  }

  try {
    return new URL(referer).origin;
  } catch {
    return null;
  }
}

export function csrfProtection(req: Request, _res: Response, next: NextFunction) {
  if (safeMethods.has(req.method)) {
    next();
    return;
  }

  const origin = requestOrigin(req);
  if (!origin || !allowedOrigins.includes(origin)) {
    next(new AppError("Request origin is not allowed", 403));
    return;
  }

  const header = req.get("x-csrf-token");
  const cookie = req.cookies?.[env.CSRF_COOKIE_NAME];
  if (!header || !/^[a-f0-9]{48}$/.test(header) || header !== cookie) {
    next(new AppError("Invalid CSRF token", 403));
    return;
  }

  next();
}
