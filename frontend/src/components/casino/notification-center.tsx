"use client";

import { Bell, CheckCheck } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { loadInbox, type Inbox } from "@/features/dashboard/notification-bell";
import { useUserSocket } from "@/hooks/useTableSocket";
import { cn } from "@/lib/cn";
import { formatDateTime } from "@/lib/format";
import { markAllNotificationsRead, markNotificationRead } from "@/services/me";

// Header popover with the latest notifications. Shares the inbox loader and
// socket with the full /dashboard/notifications page.
export function NotificationCenter() {
  const [open, setOpen] = useState(false);
  const [inbox, setInbox] = useState<Inbox | null>(null);
  const version = useRef(0);
  const panel = useRef<HTMLDivElement>(null);

  useUserSocket(({ unread, item, readId }) => {
    version.current++;
    setInbox((prev) => {
      if (!prev) return prev;
      const items = item ? [item, ...prev.items.filter((i) => i.id !== item.id)]
        : readId ? prev.items.map((i) => (i.id === readId || readId === "all" ? { ...i, readAt: i.readAt ?? new Date().toISOString() } : i))
          : prev.items;
      return { ...prev, unread, items };
    });
  }, async () => {
    const current = ++version.current;
    try {
      const data = await loadInbox();
      if (version.current === current) setInbox(data);
    } catch {
      // Keep the last confirmed inbox while offline.
    }
  });

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent | KeyboardEvent) => {
      if (event instanceof KeyboardEvent ? event.key === "Escape" : !panel.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  async function markAll() {
    await markAllNotificationsRead().catch(() => undefined);
    setInbox((prev) => prev && { ...prev, unread: 0, items: prev.items.map((i) => ({ ...i, readAt: i.readAt ?? new Date().toISOString() })) });
  }

  const unread = inbox?.unread ?? 0;
  return (
    <div className="relative" ref={panel}>
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen((v) => !v)}
        className="relative inline-flex size-11 shrink-0 items-center justify-center rounded-lg border border-gold/30 bg-black/30 text-paper transition-colors hover:border-gold-bright hover:text-gold-bright"
      >
        <Bell className="size-5" aria-hidden />
        <span className="sr-only" aria-live="polite">Notifications, {unread} unread</span>
        {unread > 0 && (
          <span aria-hidden className="absolute -top-1.5 -right-1.5 min-w-5 rounded-full bg-gold px-1 text-center text-[11px] leading-5 font-bold text-ink ring-2 ring-ink">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>
      {open && (
        <div role="dialog" aria-label="Notifications"
          className="casino-panel absolute right-0 z-50 mt-2 w-[min(92vw,24rem)] max-sm:fixed max-sm:inset-x-3 max-sm:w-auto overflow-hidden rounded-xl border-gold/45 shadow-lift">
          <div className="flex items-center justify-between border-b border-line-soft px-4 py-3">
            <p className="text-lg font-bold">Notifications</p>
            {unread > 0 && (
              <button type="button" onClick={markAll} className="flex items-center min-h-9 gap-1.5 text-sm font-bold text-gold-bright hover:underline">
                <CheckCheck className="size-4" />Mark all read
              </button>
            )}
          </div>
          <ul className="max-h-96 divide-y divide-line-soft overflow-y-auto">
            {!inbox && <li className="px-4 py-6 text-mist">Loading…</li>}
            {inbox && !inbox.items.length && <li className="px-4 py-6 text-mist">You’re all caught up.</li>}
            {inbox?.items.slice(0, 8).map((item) => {
              const body = (
                <>
                  <span className="flex items-start gap-2">
                    <span className={cn("mt-2 size-2 shrink-0 rounded-full", item.readAt ? "bg-transparent" : "bg-gold-bright")} />
                    <span className="min-w-0">
                      <span className="block font-semibold">{item.title}</span>
                      <span className="line-clamp-2 block text-[0.9375rem] text-mist">{item.body}</span>
                      <span className="mt-1 block text-sm text-muted">{formatDateTime(item.createdAt)}</span>
                    </span>
                  </span>
                </>
              );
              const onClick = () => {
                if (!item.readAt) void markNotificationRead(item.id).catch(() => undefined);
                setOpen(false);
              };
              return (
                <li key={item.id}>
                  {item.href
                    ? <Link href={item.href} onClick={onClick} className="block px-4 py-3 hover:bg-white/4">{body}</Link>
                    : <button type="button" onClick={onClick} className="block w-full px-4 py-3 text-left hover:bg-white/4">{body}</button>}
                </li>
              );
            })}
          </ul>
          <Link href="/dashboard/notifications" onClick={() => setOpen(false)} className="block border-t border-line-soft px-4 py-3 text-center font-bold text-gold-bright hover:bg-white/4">
            View all notifications
          </Link>
        </div>
      )}
    </div>
  );
}
