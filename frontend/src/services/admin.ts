import type { ApiSuccess } from "@/types/api";
import type {
  AdminDashboardData,
  AdminDrawsPage,
  AdminUserDetail,
  AdminUsersPage,
  AuditLogPage,
  PlatformSettings,
  VerificationReport,
} from "@/types/admin";
import type { UserRole } from "@/types/auth";
import type { PaginatedTables, Pagination, PublicDraw, PublicTable } from "@/types/table";
import type { PayoutTier, TableCategory, TableShape, TableTheme } from "@/types/finance";
import { apiRequest } from "./api";

export interface EconomyInput {
  joiningFee: string;
  bidding: {
    enabled: boolean;
    minBid?: string;
    maxBid?: string;
    defaultBid?: string;
    increment?: string;
    maxBidsPerUser?: number;
    deadline?: string | null;
  };
  payout: { deductionPercent: number; deductionLabel?: string; tiers: PayoutTier[] };
}

function qs(params: Record<string, string | number | undefined>) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") search.set(key, String(value));
  }
  const str = search.toString();
  return str ? `?${str}` : "";
}

export async function getAdminDashboard() {
  const response = await apiRequest<ApiSuccess<AdminDashboardData>>("/admin/dashboard", {
    session: true,
  });
  return response.data;
}

export async function listAdminTables(options: {
  page?: number; pageSize?: number; search?: string; status?: string; sort?: string;
} = {}) {
  const response = await apiRequest<ApiSuccess<PaginatedTables>>(`/admin/tables${qs(options)}`, { session: true });
  return response.data;
}

export async function getAdminParticipants(id: string, options: {
  page?: number; search?: string; status?: string;
}) {
  const response = await apiRequest<ApiSuccess<{
    table: PublicTable;
    items: Array<{
      id: string; userId: string; fullName: string; email: string;
      canRelease: boolean;
      joinedAt: string; withdrawnAt: string | null; status: "active" | "withdrawn";
    }>;
    pagination: Pagination;
  }>>(`/admin/tables/${encodeURIComponent(id)}/participants${qs(options)}`, { session: true });
  return response.data;
}

export function releaseSuspendedSeat(table: string, participant: string, reason: string) {
  return apiRequest(`/admin/tables/${encodeURIComponent(table)}/participants/${encodeURIComponent(participant)}/release`, {
    method: "POST", body: JSON.stringify({ reason }),
  });
}

export async function getAdminTable(id: string) {
  const response = await apiRequest<
    ApiSuccess<{
      table: PublicTable & { cancellationReason?: string; cancelledAt?: string | null };
      participantCount: number;
      draws: Array<{
        id: string;
        identifier: string;
        status: string;
        scheduledAt: string;
        executedAt: string | null;
        publishedAt: string | null;
        winnerCount: number;
        seedCommitment: string;
        seedReveal: string | null;
        participantsSnapshotHash: string | null;
        participantsSnapshotCount: number;
      }>;
    }>
  >(`/admin/tables/${encodeURIComponent(id)}`, { session: true });
  return response.data;
}

export async function createAdminTable(input: {
  name: string;
  summary: string;
  description?: string;
  rules?: string;
  bannerAccent?: "emerald" | "violet" | "gold" | "slate";
  maxParticipants: number;
  winnerCount: number;
  drawScheduledAt: string;
  registrationOpensAt?: string | null;
  registrationClosesAt?: string | null;
  registrationOpen?: boolean;
  status?: "draft" | "upcoming" | "open" | "closed";
  featured?: boolean;
  visibility?: "public" | "unlisted";
  participationMode?: "free";
  category?: TableCategory;
  shape?: TableShape;
  theme?: TableTheme;
  imageUrl?: string;
  eligibility?: string;
  minParticipants?: number | null;
  economy?: EconomyInput;
}) {
  const response = await apiRequest<ApiSuccess<{ table: PublicTable }>>("/admin/tables", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return response.data.table;
}

export async function updateAdminTable(
  id: string,
  input: Partial<Parameters<typeof createAdminTable>[0]>,
) {
  const response = await apiRequest<ApiSuccess<{ table: PublicTable }>>(
    `/admin/tables/${id}`,
    { method: "PATCH", body: JSON.stringify(input) },
  );
  return response.data.table;
}

export async function deleteAdminTable(id: string) {
  await apiRequest<ApiSuccess<{ deleted: boolean }>>(`/admin/tables/${id}`, {
    method: "DELETE",
  });
}

export async function cancelAdminTable(id: string, reason: string) {
  const response = await apiRequest<ApiSuccess<{ table: PublicTable }>>(`/admin/tables/${id}/cancel`, {
    method: "POST", body: JSON.stringify({ reason }),
  });
  return response.data.table;
}

export async function openAdminRegistration(id: string) {
  const response = await apiRequest<ApiSuccess<{ table: PublicTable }>>(
    `/admin/tables/${id}/open`,
    { method: "POST" },
  );
  return response.data.table;
}

export async function closeAdminRegistration(id: string) {
  const response = await apiRequest<ApiSuccess<{ table: PublicTable }>>(
    `/admin/tables/${id}/close`,
    { method: "POST" },
  );
  return response.data.table;
}

export async function listAdminDraws(options: {
  page?: number;
  pageSize?: number;
  status?: string;
} = {}) {
  const response = await apiRequest<ApiSuccess<AdminDrawsPage>>(
    `/admin/draws${qs(options)}`,
    { session: true },
  );
  return response.data;
}

export async function executeAdminDraw(id: string) {
  const response = await apiRequest<ApiSuccess<{ draw: PublicDraw }>>(
    `/admin/draws/${id}/execute`,
    { method: "POST" },
  );
  return response.data.draw;
}

export async function publishAdminDraw(id: string) {
  const response = await apiRequest<ApiSuccess<{ draw: PublicDraw }>>(
    `/admin/draws/${id}/publish`,
    { method: "POST" },
  );
  return response.data.draw;
}

export async function cancelAdminDraw(id: string, reason: string) {
  const response = await apiRequest<ApiSuccess<{ draw: PublicDraw }>>(
    `/admin/draws/${id}/cancel`,
    { method: "POST", body: JSON.stringify({ reason }) },
  );
  return response.data.draw;
}

export async function verifyAdminDraw(id: string) {
  const response = await apiRequest<ApiSuccess<{ report: VerificationReport }>>(
    `/admin/draws/${id}/verify`,
    { session: true },
  );
  return response.data.report;
}

export async function listAdminUsers(options: {
  page?: number;
  pageSize?: number;
  search?: string;
  role?: UserRole;
} = {}) {
  const response = await apiRequest<ApiSuccess<AdminUsersPage>>(
    `/admin/users${qs(options)}`,
    { session: true },
  );
  return response.data;
}

export async function getAdminUser(id: string, pages: { participationPage?: number; winsPage?: number } = {}) {
  const response = await apiRequest<ApiSuccess<AdminUserDetail>>(`/admin/users/${id}${qs(pages)}`, {
    session: true,
  });
  return response.data;
}

export async function updateAdminUser(
  id: string,
  input: { isActive?: boolean; suspensionReason?: string; role?: UserRole },
) {
  const response = await apiRequest<ApiSuccess<{ user: { id: string; isActive: boolean; role: UserRole; suspensionReason: string } }>>(
    `/admin/users/${id}`,
    { method: "PATCH", body: JSON.stringify(input) },
  );
  return response.data.user;
}

export async function listAdminAuditLogs(options: {
  page?: number;
  pageSize?: number;
  action?: string;
  entityType?: string;
} = {}) {
  const response = await apiRequest<ApiSuccess<AuditLogPage>>(
    `/admin/audit-logs${qs(options)}`,
    { session: true },
  );
  return response.data;
}

export async function broadcastAdminNotification(input: {
  title: string;
  body: string;
  href?: string;
}) {
  const response = await apiRequest<ApiSuccess<{ sent: number }>>(
    `/admin/notifications/broadcast`,
    { method: "POST", body: JSON.stringify(input) },
  );
  return response.data;
}

export async function getAdminSettings() {
  const response = await apiRequest<ApiSuccess<{ settings: PlatformSettings }>>(
    `/admin/settings`,
    { session: true },
  );
  return response.data.settings;
}

export async function updateAdminSettings(input: Partial<PlatformSettings>) {
  await apiRequest<ApiSuccess<{ updated: boolean }>>(`/admin/settings`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}
