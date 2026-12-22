import type { UserDocument } from "../models/user.model";
import type { PublicUser } from "../types/user";

export function toPublicUser(user: UserDocument): PublicUser {
  return {
    id: user._id.toString(),
    fullName: user.fullName,
    username: user.username ?? undefined,
    email: user.email,
    mobileNumber: user.mobileNumber,
    role: user.role,
    emailVerified: user.emailVerified,
    createdAt: user.createdAt.toISOString(),
    lastLoginAt: user.lastLoginAt ? user.lastLoginAt.toISOString() : null,
    isActive: user.isActive,
    avatarColor: user.avatarColor,
    jurisdiction: user.jurisdiction,
    ageConfirmed: user.ageConfirmed,
    confirmedMinAge: user.confirmedMinAge,
    notificationPreferences: {
      email: user.notificationPreferences?.email ?? true,
      inApp: user.notificationPreferences?.inApp ?? true,
    },
  };
}
