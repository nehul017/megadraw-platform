import type { ApiSuccess } from "@/types/api";
import type {
  DrawDetailData,
  PaginatedDraws,
  PaginatedTables,
  PlatformStats,
  PublicDraw,
  PublicParticipant,
  PublicTable,
  PublicWinner,
  Pagination,
  TableDetailsData,
  VerificationReport,
} from "@/types/table";
import { apiRequest } from "./api";

export async function getTables(options: {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: string;
  sort?: string;
  available?: boolean;
  featured?: boolean;
  minCapacity?: number;
  maxCapacity?: number;
} = {}) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(options)) {
    if (value !== undefined && value !== null && value !== "") {
      query.set(key, String(value));
    }
  }
  const qs = query.toString();
  const response = await apiRequest<ApiSuccess<PaginatedTables | PublicTable[]>>(
    `/tables${qs ? `?${qs}` : ""}`,
  );
  return normalizePaginatedTables(response.data);
}

const emptyPagination: Pagination = {
  page: 1,
  pageSize: 0,
  total: 0,
  pages: 1,
};

function normalizePaginatedTables(
  data: PaginatedTables | PublicTable[] | null | undefined,
): PaginatedTables {
  if (!data) {
    return { items: [], pagination: emptyPagination };
  }
  if (Array.isArray(data)) {
    return {
      items: data,
      pagination: {
        page: 1,
        pageSize: data.length,
        total: data.length,
        pages: 1,
      },
    };
  }
  const items = Array.isArray(data.items) ? data.items : [];
  const pagination = data.pagination ?? {
    ...emptyPagination,
    pageSize: items.length,
    total: items.length,
  };
  return { items, pagination };
}

// Backwards-compatible helper for callers that just want the list
export async function getTablesList(
  options: Parameters<typeof getTables>[0] = {},
) {
  const data = await getTables(options);
  return data.items;
}

export async function getTable(slug: string) {
  const response = await apiRequest<ApiSuccess<TableDetailsData>>(`/tables/${encodeURIComponent(slug)}`, {
    session: true,
  });
  return response.data;
}

export async function getTableParticipants(slug: string, limit = 60) {
  const response = await apiRequest<ApiSuccess<{ participants: PublicParticipant[] }>>(
    `/tables/${encodeURIComponent(slug)}/participants?limit=${limit}`,
  );
  return response.data.participants;
}

export async function joinTable(slug: string) {
  const response = await apiRequest<ApiSuccess<{ table: PublicTable }>>(
    `/tables/${slug}/join`,
    { method: "POST" },
  );
  return response.data.table;
}

export async function leaveTable(slug: string) {
  const response = await apiRequest<ApiSuccess<{ table: PublicTable | null }>>(
    `/tables/${slug}/leave`,
    { method: "POST" },
  );
  return response.data.table;
}

export async function getWinners(limit = 8) {
  const response = await apiRequest<ApiSuccess<{ winners: PublicWinner[] }>>(
    `/winners?limit=${limit}`,
  );
  return response.data.winners;
}

export async function getStats() {
  const response = await apiRequest<ApiSuccess<{ stats: PlatformStats }>>("/stats");
  return response.data.stats;
}

export async function getUpcomingDraws(limit = 12) {
  const response = await apiRequest<ApiSuccess<{ items: PublicDraw[] }>>(
    `/draws/upcoming?limit=${limit}`,
  );
  return response.data.items;
}

export async function getDrawHistory(limit = 24) {
  const response = await apiRequest<ApiSuccess<{ items: PublicDraw[] }>>(
    `/draws/history?limit=${limit}`,
  );
  return response.data.items;
}

export async function getDraw(id: string) {
  const response = await apiRequest<ApiSuccess<DrawDetailData>>(`/draws/${id}`);
  return response.data;
}

export async function getDrawVerification(id: string) {
  const response = await apiRequest<ApiSuccess<{ report: VerificationReport }>>(
    `/draws/${id}/verify`,
  );
  return response.data.report;
}

// Dashboard-style paginated draws
export async function getDrawsPaginated() {
  const response = await apiRequest<ApiSuccess<PaginatedDraws>>(`/draws/history?limit=48`);
  // The REST endpoint returns `items`, not paginated. Coerce.
  const items = (response.data as unknown as { items: PublicDraw[] }).items ?? [];
  return { items, pagination: { page: 1, pageSize: items.length, total: items.length, pages: 1 } };
}
