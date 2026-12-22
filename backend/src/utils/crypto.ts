import { createHash, randomBytes, randomUUID } from "node:crypto";

export function createRawToken(bytes = 32) {
  return randomBytes(bytes).toString("hex");
}

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function createId() {
  return randomUUID();
}
