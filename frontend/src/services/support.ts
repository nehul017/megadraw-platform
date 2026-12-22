import type { ApiSuccess } from "@/types/api";
import { apiRequest, ApiError } from "./api";

export const topics = {
  account: "Account & sign-in",
  tables: "Tables & entries",
  draws: "Draws & results",
  technical: "Technical issue",
  other: "Something else",
};
export const statuses = {
  open: "Open", in_progress: "In progress", answered: "Answered", resolved: "Resolved", closed: "Closed",
};
export type TicketStatus = keyof typeof statuses;
export type Receipt = { reference: string; accessKey: string };
export type TicketSummary = {
  reference: string;
  subject: string;
  topic: keyof typeof topics;
  status: TicketStatus;
  source: "member" | "guest";
  updatedAt: string;
};
export type Ticket = TicketSummary & {
  messages: { author: "staff" | "requester"; message: string; createdAt: string }[];
  requester?: { name: string; email: string } | null;
  canReply: boolean;
};
export type TicketList = {
  items: TicketSummary[];
  pagination: { page: number; pageSize: number; total: number; totalPages: number };
};

async function support<T>(path: string, body?: object, method = body ? "POST" : "GET") {
  const response = await apiRequest<ApiSuccess<T>>(`/support${path}`, {
    method, session: true, body: body ? JSON.stringify(body) : undefined,
  });
  return response.data;
}

function collection(staff: boolean) {
  return staff ? "/admin/tickets" : "/tickets";
}

export function listTickets(staff: boolean, query: URLSearchParams) {
  return support<TicketList>(`${collection(staff)}?${query}`);
}

export function submitContact(form: FormData) {
  return support<Receipt>("/contact", Object.fromEntries(form));
}

export function submitTicket(form: FormData) {
  return support<{ ticket: Ticket }>("/tickets", Object.fromEntries(form));
}

export function getTicket(staff: boolean, reference: string, receipt?: Receipt) {
  return receipt
    ? support<{ ticket: Ticket }>("/contact/thread", receipt)
    : support<{ ticket: Ticket }>(`${collection(staff)}/${encodeURIComponent(reference)}`);
}

export function reply(staff: boolean, reference: string, message: string, receipt?: Receipt) {
  return receipt
    ? support<{ ticket: Ticket }>("/contact/replies", { ...receipt, message })
    : support<{ ticket: Ticket }>(`${collection(staff)}/${encodeURIComponent(reference)}/replies`, { message });
}

export function updateStatus(reference: string, status: TicketStatus) {
  return support<{ ticket: Ticket }>(`/admin/tickets/${encodeURIComponent(reference)}/status`, { status }, "PATCH");
}

export function supportError(error: unknown) {
  if (!(error instanceof ApiError)) return "Couldn’t reach support. Check your connection and try again.";
  if (error.status === 401) return "Your session expired. Sign in again to continue.";
  if (error.status === 400 && Array.isArray(error.errors)) {
    const first = error.errors[0];
    if (first?.path === "accessKey") return "Check the private access key.";
    if (first?.path === "reference") return "Check the ticket reference.";
    if (first?.message) return String(first.message);
  }
  return error.message;
}
