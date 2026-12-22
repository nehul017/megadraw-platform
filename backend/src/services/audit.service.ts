import type { Request } from "express";
import type { ClientSession, Types } from "mongoose";
import { AuditLog } from "../models/audit-log.model";

interface AuditInput {
  actorId?: Types.ObjectId | string | null;
  action: string;
  entityType: string;
  entityId?: string;
  metadata?: Record<string, unknown>;
  req?: Request;
}

function clientIp(req?: Request) {
  if (!req) {
    return "";
  }

  return req.ip?.slice(0,80) ?? "";
}

export async function recordAudit(input: AuditInput, session?: ClientSession | null) {
  try {
    await new AuditLog({
      actorId: input.actorId ?? null,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId ?? "",
      metadata: input.metadata ?? {},
      ip: clientIp(input.req),
      userAgent: input.req?.get("user-agent")?.slice(0,400) ?? "",
    }).save({ session: session ?? undefined });
  } catch {
    console.error("Failed to write audit log",input.action);
    throw new Error("Audit unavailable");
  }
}
