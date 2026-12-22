import type { NextFunction, Request, Response } from "express";
import { env } from "../config/env";
import { getPlatformSettings } from "../models/platform-settings.model";
import { Session } from "../models/session.model";
import { User } from "../models/user.model";
import { verifyAccessToken } from "../services/token.service";
import { AppError } from "../utils/app-error";

function readAccessToken(req: Request) {
  const cookieToken = req.cookies?.[env.COOKIE_NAME];
  if (typeof cookieToken === "string" && cookieToken.length > 0) {
    return cookieToken;
  }

  const header = req.header("authorization");
  if (header?.startsWith("Bearer ")) {
    return header.slice("Bearer ".length).trim();
  }

  return null;
}

export function authenticate(req: Request, _res: Response, next: NextFunction) {
  void authenticateRequest(req, true).then(next).catch(next);
}

export function optionalAuthenticate(req: Request, _res: Response, next: NextFunction) {
  void authenticateRequest(req, false).then(next).catch(next);
}

async function authenticateRequest(req: Request, required: boolean) {
  const token = readAccessToken(req);

  if (!token) {
    if (required) {
      throw new AppError("Authentication required", 401);
    }
    return;
  }

  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch {
    if (required) throw new AppError("Session expired", 401);
    return;
  }

  const session = await Session.exists({
    jti: payload.jti,
    userId: payload.sub,
    revokedAt: null,
    expiresAt: { $gt: new Date() },
  });
  if (!session) {
    if (required) throw new AppError("Session expired", 401);
    return;
  }

  const user = await User.findById(payload.sub).select("isActive role emailVerified");
  if (!user?.isActive) {
    if (required) throw new AppError("Account unavailable", 423);
    return;
  }
  req.user = {
    id: user._id.toString(),
    role: user.role,
    emailVerified: user.emailVerified,
    jti: payload.jti,
  };
}

export async function requireEmailVerified(req: Request, _res: Response, next: NextFunction) {
  if (!req.user) {
    next(new AppError("Authentication required", 401));
    return;
  }

  if (!req.user.emailVerified && (await getPlatformSettings()).requireEmailVerification) {
    next(new AppError("Verify your email before joining a table", 403));
    return;
  }

  next();
}
