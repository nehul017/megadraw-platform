export const userRoles = [
  "user",
  "support",
  "moderator",
  "admin",
  "super_admin",
] as const;

export type UserRole = (typeof userRoles)[number];

export const adminRoles: ReadonlyArray<UserRole> = [
  "support",
  "moderator",
  "admin",
  "super_admin",
];

export const writeAdminRoles: ReadonlyArray<UserRole> = ["admin", "super_admin"];

export interface PublicUser {
  id: string;
  fullName: string;
  username?: string;
  email: string;
  mobileNumber: string;
  role: UserRole;
  emailVerified: boolean;
  createdAt: string;
  lastLoginAt: string | null;
  isActive: boolean;
  avatarColor?: string;
  jurisdiction?: string;
  ageConfirmed?: boolean;
  confirmedMinAge?: number | null;
  notificationPreferences?: { email: boolean; inApp: boolean };
}
