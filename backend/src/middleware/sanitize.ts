import type { NextFunction, Request, Response } from "express";

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function stripDangerousKeys(value: unknown, depth=0): unknown {
  if (depth > 32) return null;
  if (Array.isArray(value)) {
    return value.map(item=>stripDangerousKeys(item, depth+1));
  }

  if (!isPlainObject(value)) {
    return value;
  }

  const result: Record<string, unknown> = {};
  for (const [key, nested] of Object.entries(value)) {
    if (key.startsWith("$") || key.includes(".") || ["__proto__", "constructor", "prototype"].includes(key)) {
      continue;
    }
    result[key] = stripDangerousKeys(nested,depth+1);
  }
  return result;
}

export function sanitizeRequest(req: Request, _res: Response, next: NextFunction) {
  if (req.body && typeof req.body === "object") {
    req.body = stripDangerousKeys(req.body);
  }

  next();
}
