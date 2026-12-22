import type { NextFunction, Request, Response } from "express";
import type { UserRole } from "../types/user";
import { adminRoles, writeAdminRoles } from "../types/user";
import { getPlatformSettings } from "../models/platform-settings.model";
import { AppError } from "../utils/app-error";

export function authorize(...roles: UserRole[]) {
  return async (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      next(new AppError("Authentication required", 401));
      return;
    }

    if (!roles.includes(req.user.role)) {
      next(new AppError("You do not have access to this resource", 403));
      return;
    }

    if (
      !roles.includes("user") &&
      !req.user.emailVerified &&
      (await getPlatformSettings()).requireVerifiedStaff
    ) {
      next(new AppError("Verify your email to access staff tools", 403));
      return;
    }
    next();
  };
}

export const requireAdmin = authorize(...adminRoles);
export const requireOperations = authorize("moderator", "admin", "super_admin");
export const requireWriteAdmin = authorize(...writeAdminRoles);
export const requireSuperAdmin = authorize("super_admin");
export const requireUserManager = authorize("admin", "super_admin");
export const requireAuditReader = authorize("admin", "super_admin");
export const requireSecurityReader = authorize("admin", "super_admin");

// Role assignment and account moderation are distinct permissions. Bootstrap is
// the only way to create a super admin; peers and self are never editable.
export function assertUserChange(
  actor: { id: string; role: UserRole },
  target: { id: string; role: UserRole },
  newRole?: UserRole,
) {
  if (
    actor.id === target.id ||
    target.role === "super_admin" ||
    newRole === "super_admin" ||
    (actor.role !== "super_admin" &&
      !(actor.role === "admin" && target.role === "user" && newRole === undefined))
  ) {
    throw new AppError("You cannot make this account change", 403);
  }
}
