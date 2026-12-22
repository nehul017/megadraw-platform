export type UserRole = "user" | "support" | "moderator" | "admin" | "super_admin";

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

export interface SignupPolicy {
  allowSignups: boolean;
  minAge: number;
  requireEmailVerification: boolean;
  jurisdictions: string[];
}

export interface AuthResponse {
  user: PublicUser;
}

export interface NotificationItem {
  id: string;
  category: "system" | "account" | "table" | "draw" | "result" | "security";
  title: string;
  body: string;
  href: string | null;
  readAt: string | null;
  createdAt: string;
}

export interface SessionItem {
  id: string;
  userAgent: string;
  ip: string;
  rememberMe: boolean;
  createdAt: string;
  expiresAt: string;
  isCurrent: boolean;
}
