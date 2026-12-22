import type { NextFunction, Request, Response } from "express";
import { env } from "../config/env";
import { User } from "../models/user.model";
import {
  loginUser,
  logoutUser,
  refreshSession,
  registerUser,
  requestPasswordReset,
  resendVerification,
  resetPassword,
  verifyEmail,
} from "../services/auth.service";
import { signupPolicy } from "../services/signup-policy.service";
import { toPublicUser } from "../services/user-serializer";
import type { ApiSuccess } from "../types/api";
import type { PublicUser } from "../types/user";
import { AppError } from "../utils/app-error";
import { createRawToken } from "../utils/crypto";
import { setCsrfCookie } from "../utils/cookies";

function body<T>(req: Request) {
  return req.validated?.body as T;
}

export async function register(req: Request, res: Response, next: NextFunction) {
  try {
    const payload = body<Parameters<typeof registerUser>[2]>(req);
    const user = await registerUser(req, res, payload);
    res.status(201).json({ success: true, data: { user } } satisfies ApiSuccess<{ user: PublicUser }>);
  } catch (error) {
    next(error);
  }
}

export async function registrationPolicy(_req: Request, res: Response) {
  res.json({ success: true, data: await signupPolicy() });
}

export async function refresh(req: Request, res: Response) {
  const user = await refreshSession(req, res);
  res.json({ success: true, data: { user } });
}

export async function login(req: Request, res: Response, next: NextFunction) {
  try {
    const payload = body<{
      identifier: string;
      password: string;
      rememberMe: boolean;
    }>(req);
    const user = await loginUser(req, res, payload);
    res.status(200).json({ success: true, data: { user } } satisfies ApiSuccess<{ user: PublicUser }>);
  } catch (error) {
    next(error);
  }
}

export async function logout(req: Request, res: Response, next: NextFunction) {
  try {
    await logoutUser(req, res);
    res.status(200).json({ success: true, data: { loggedOut: true } });
  } catch (error) {
    next(error);
  }
}

export async function me(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) {
      throw new AppError("Authentication required", 401);
    }

    const user = await User.findById(req.user.id);
    if (!user) {
      throw new AppError("Authentication required", 401);
    }

    res.status(200).json({
      success: true,
      data: { user: toPublicUser(user) },
    } satisfies ApiSuccess<{ user: PublicUser }>);
  } catch (error) {
    next(error);
  }
}

export async function forgotPassword(req: Request, res: Response, next: NextFunction) {
  try {
    const { email } = body<{ email: string }>(req);
    await requestPasswordReset(email, req);
    res.status(200).json({
      success: true,
      data: {
        message: "If an account exists for that email, a reset link has been sent.",
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function resetPasswordHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const payload = body<{ token: string; password: string }>(req);
    await resetPassword(payload.token, payload.password, req);
    res.status(200).json({
      success: true,
      data: { message: "Password updated. You can now sign in." },
    });
  } catch (error) {
    next(error);
  }
}

export async function verifyEmailHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { token } = body<{ token: string }>(req);
    const user = await verifyEmail(token, req);
    res.status(200).json({ success: true, data: { user } });
  } catch (error) {
    next(error);
  }
}

export async function resendVerificationHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    if (!req.user) {
      throw new AppError("Authentication required", 401);
    }

    await resendVerification(req.user.id, req);
    res.status(200).json({
      success: true,
      data: { message: "A new verification link has been sent." },
    });
  } catch (error) {
    next(error);
  }
}

export function csrfToken(req: Request, res: Response) {
  const existing = req.cookies?.[env.CSRF_COOKIE_NAME];
  const token = typeof existing === "string" && /^[a-f0-9]{48}$/.test(existing) ? existing : createRawToken(24);
  setCsrfCookie(res, token, env.SESSION_REMEMBER_DAYS * 24 * 60 * 60 * 1000);
  res.status(200).json({ success: true, data: { csrfToken: token } });
}
