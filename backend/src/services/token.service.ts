import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { userRoles, type UserRole } from "../types/user";
import { createId } from "../utils/crypto";

export interface AccessTokenPayload {
  sub: string;
  role: UserRole;
  emailVerified: boolean;
  jti: string;
}

export function signAccessToken(payload: AccessTokenPayload, expiresInSeconds: number) {
  // The JTI identifies the device session across renewals. Each JWT is distinct
  // even when a refresh is requested in the same second as sign-in.
  return jwt.sign({ ...payload, nonce: createId() }, env.JWT_SECRET, {
    algorithm: "HS256",
    issuer: "megadraw",
    audience: "megadraw-api",
    expiresIn: expiresInSeconds,
  });
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  const payload = jwt.verify(token, env.JWT_SECRET, {
    algorithms: ["HS256"],
    issuer: "megadraw",
    audience: "megadraw-api",
  });

  if (
    typeof payload === "string" ||
    typeof payload.exp !== "number" ||
    typeof payload.sub !== "string" ||
    typeof payload.jti !== "string" ||
    typeof payload.role !== "string" ||
    !userRoles.includes(payload.role as UserRole) ||
    typeof payload.emailVerified !== "boolean"
  ) {
    throw new Error("Invalid token payload");
  }

  return {
    sub: payload.sub,
    role: payload.role as UserRole,
    emailVerified: payload.emailVerified,
    jti: payload.jti,
  };
}
