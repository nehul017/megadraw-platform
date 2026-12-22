import type { PublicTable, PublicDraw, VerificationReport } from "./table";
import type { PublicUser, UserRole } from "./auth";

export interface AdminDashboardData {
  health: {
    databaseConnected: boolean;
    uptimeSeconds: number;
    maintenanceMode: boolean;
    checkedAt: string;
  };
  dailyActivity: Array<{
    date: string;
    registrations: number;
    joins: number;
    published: number;
  }>;
  upcomingDraws: Array<{ id: string; identifier: string; scheduledAt: string }>;
  counts: {
    usersTotal: number;
    usersActive: number;
    usersNewLast7Days: number;
    tablesTotal: number;
    tablesOpen: number;
    tablesCompleted: number;
    drawsScheduled: number;
    drawsProcessing: number;
    drawsCompleted: number;
    drawsPublished: number;
  };
  recentAudits: Array<{
    id: string;
    actorId: string | null;
    action: string;
    entityType: string;
    entityId: string;
    createdAt: string;
    ip: string;
  }>;
  recentRegistrations: Array<{
    id: string;
    fullName: string;
    email: string;
    createdAt: string;
    role: UserRole;
  }>;
  recentTables: PublicTable[];
}

export interface AdminUserRow {
  id: string;
  fullName: string;
  email: string;
  username: string | null;
  role: UserRole;
  emailVerified: boolean;
  isActive: boolean;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface AdminUsersPage {
  items: AdminUserRow[];
  pagination: { page: number; pageSize: number; total: number; pages: number };
}

export interface AdminUserDetail {
  auditHistory: AuditLogPage;
  participationPagination: AdminUsersPage["pagination"];
  winsPagination: AdminUsersPage["pagination"];
  user: PublicUser & {
    suspendedAt: string | null;
    suspensionReason: string;
    lastLoginIp: string;
  };
  participations: Array<{
    id: string;
    tableId: string;
    tableName: string;
    status: string;
    joinedAt: string;
  }>;
  wins: Array<{
    id: string;
    drawId: string;
    drawIdentifier: string;
    placement: number;
    tableName: string;
    publishedAt: string;
  }>;
}

export interface AdminDrawsPage {
  items: PublicDraw[];
  pagination: { page: number; pageSize: number; total: number; pages: number };
}

export interface AuditLogEntry {
  id: string;
  actorId: string | null;
  action: string;
  entityType: string;
  entityId: string;
  ip: string;
  userAgent: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface AuditLogPage {
  items: AuditLogEntry[];
  pagination: { page: number; pageSize: number; total: number; pages: number };
}

export interface PlatformSettings {
  platformName: string;
  logoUrl: string;
  tagline: string;
  maintenanceMode: boolean;
  allowSignups: boolean;
  readonly allowPaidEntry: false;
  readonly allowDeposits: false;
  readonly allowWithdrawals: false;
  readonly allowRealMoneyPrizes: false;
  readonly allowRealMoneyWallet: false;
  readonly allowPaymentGateway: false;
  readonly allowCashOut: false;
  readonly allowPayouts: false;
  emailSenderName: string;
  emailReplyTo: string;
  emailNotificationsEnabled: boolean;
  inAppNotificationsEnabled: boolean;
  requireVerifiedStaff: boolean;
  requireEmailVerification: boolean;
  minAge: number;
  jurisdictionsAllowed: string[];
  jurisdictionsBlocked: string[];
  supportEmail: string;
  announcement: string;
}

export interface SecurityOverview {
  activeSessions: number;
  suspendedUsers: number;
  unverifiedUsers: number;
  failedLogins: number;
  requireVerifiedStaff: boolean;
  requireEmailVerification: boolean;
  events: Array<
    Pick<
      AuditLogEntry,
      "id" | "action" | "createdAt" | "actorId" | "entityId" | "entityType"
    >
  >;
}

export type { VerificationReport };
