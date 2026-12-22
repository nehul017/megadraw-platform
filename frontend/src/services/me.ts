import type { ApiSuccess } from "@/types/api";
import type { NotificationItem, PublicUser, SessionItem } from "@/types/auth";
import type { DashboardData, PublicTable } from "@/types/table";
import { apiRequest } from "./api";

export interface MemberPreferences {
  photo: string | null;
  hideContactDetails: boolean;
  reduceMotion: boolean;
  pausedUntil: string | null;
  mobileVerified: boolean;
}

export interface MemberResult {
  id: string;
  drawIdentifier: string;
  tableName: string;
  placement: number | null;
  publishedAt: string;
  verifiedAt: string | null;
  snapshotHash: string;
}

export interface MemberActivity {
  id: string;
  action: string;
  entityType: string;
  createdAt: string;
}

export type MemberDashboard = Omit<DashboardData, "recentResults" | "myWins"> & {
  recentResults: MemberResult[];
  myWins: MemberResult[];
  stats: DashboardData["stats"] & { completedDraws: number };
};

export async function getMemberDashboard() {
  const response = await apiRequest<ApiSuccess<MemberDashboard>>("/me/dashboard", { session: true });
  return response.data;
}

export async function getPreferences() {
  const response = await apiRequest<ApiSuccess<MemberPreferences>>("/me/preferences", { session: true });
  return response.data;
}

export async function savePreferences(input: Partial<Pick<MemberPreferences, "photo" | "hideContactDetails" | "reduceMotion">>) {
  await apiRequest<ApiSuccess<{ updated: true }>>("/me/preferences", {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export async function pauseParticipation(days: number) {
  const response = await apiRequest<ApiSuccess<{ pausedUntil: string }>>("/me/self-exclusion", {
    method: "POST",
    body: JSON.stringify({ days, confirm: true }),
  });
  return response.data.pausedUntil;
}

export async function getNotifications() {
  const response = await apiRequest<
    ApiSuccess<{ items: NotificationItem[]; unread: number }>
  >("/me/notifications", { session: true });
  return response.data;
}

export async function markNotificationRead(id: string) {
  await apiRequest<ApiSuccess<{ marked: boolean }>>(`/me/notifications/${id}/read`, {
    method: "PATCH",
  });
}

export async function markAllNotificationsRead() {
  await apiRequest<ApiSuccess<{ marked: boolean }>>(`/me/notifications/read-all`, {
    method: "PATCH",
  });
}

export async function getMyParticipation() {
  const response = await apiRequest<
    ApiSuccess<{
      items: Array<{
        id: string;
        status: "active" | "withdrawn";
        joinedAt: string;
        table: PublicTable | null;
      }>;
    }>
  >("/me/participation", { session: true });
  return response.data.items;
}

export async function getMyResults() {
  const response = await apiRequest<ApiSuccess<{ items: MemberResult[] }>>("/me/results", {
    session: true,
  });
  return response.data.items;
}

export async function getActivityFeed(page = 1) {
  const response = await apiRequest<ApiSuccess<{ items: MemberActivity[]; hasMore: boolean }>>(
    `/me/activity?page=${page}`, { session: true },
  );
  return response.data;
}

export async function getSessions() {
  const response = await apiRequest<ApiSuccess<{ items: SessionItem[] }>>("/me/sessions", {
    session: true,
  });
  return response.data.items;
}

export async function revokeOtherSessions() {
  await apiRequest<ApiSuccess<{ revoked: boolean }>>(`/me/sessions/revoke-others`, {
    method: "POST",
  });
}

export async function updateProfile(input: {
  fullName?: string;
  username?: string;
  mobileNumber?: string;
  avatarColor?: "emerald" | "violet" | "gold" | "slate" | "sky";
  notificationPreferences?: { email?: boolean; inApp?: boolean };
}) {
  const response = await apiRequest<ApiSuccess<{ user: PublicUser }>>("/me/profile", {
    method: "PATCH",
    body: JSON.stringify(input),
  });
  return response.data.user;
}

export async function changePassword(input: {
  currentPassword: string;
  password: string;
  confirmPassword: string;
}) {
  await apiRequest<ApiSuccess<{ changed: boolean }>>("/me/password", {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}
