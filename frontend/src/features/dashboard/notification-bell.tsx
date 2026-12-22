"use client";

import { Bell } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { useUserSocket } from "@/hooks/useTableSocket";
import { apiRequest } from "@/services/api";
import type { ApiSuccess } from "@/types/api";
import type { NotificationItem } from "@/types/auth";

export interface Inbox {
  items: NotificationItem[];
  unread: number;
  preferences: { email: boolean; inApp: boolean };
  next: string | null;
}

// Both listeners reconcile after reconnect. Share the in-flight request only.
let pending: Promise<Inbox> | undefined;
export function loadInbox(before?: string) {
  if (!before && pending) return pending;
  const query = before ? `?before=${encodeURIComponent(before)}` : "";
  const request = apiRequest<ApiSuccess<Inbox>>(`/me/notifications${query}`, { session: true })
    .then(response => response.data);
  if (before) return request;
  pending = request.finally(() => { pending = undefined; });
  return pending;
}

export function NotificationBell() {
  const [unread, setUnread] = useState(0);
  const version = useRef(0);
  useUserSocket(({ unread }) => {
    version.current++;
    setUnread(unread);
  }, async () => {
    const current = ++version.current;
    try {
      const data = await loadInbox();
      if (version.current === current) setUnread(data.unread);
    } catch {
      // Keep the last confirmed count while offline.
    }
  });

  return (
    <Link
      href="/dashboard/notifications"
      className="relative inline-flex size-11 shrink-0 items-center justify-center rounded-xl border border-line bg-surface text-paper transition-colors hover:border-accent/50 hover:text-accent"
    >
      <Bell className="size-5" aria-hidden />
      <span className="sr-only" aria-live="polite">Notifications, {unread} unread</span>
      {unread > 0 && (
        <span
          className="absolute -top-1.5 -right-1.5 min-w-5 rounded-full bg-accent px-1 text-center text-[11px] leading-5 font-bold text-ink ring-2 ring-ink"
          aria-hidden
        >
          {unread > 99 ? "99+" : unread}
        </span>
      )}
    </Link>
  );
}
