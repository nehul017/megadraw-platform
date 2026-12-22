"use client";

import { ArrowUpRight, BellRing, CheckCheck, Mail } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { useUserSocket } from "@/hooks/useTableSocket";
import { formatDateTime } from "@/lib/format";
import {
  markAllNotificationsRead,
  markNotificationRead,
  updateProfile,
} from "@/services/me";
import { ensureCsrf } from "@/services/auth";
import type { NotificationItem } from "@/types/auth";
import { loadInbox, type Inbox } from "./notification-bell";

const toneByCategory: Record<NotificationItem["category"], "emerald" | "violet" | "gold" | "slate" | "rose" | "sky"> = {
  system: "slate",
  account: "sky",
  table: "emerald",
  draw: "violet",
  result: "gold",
  security: "rose",
};

function read(inbox: Inbox, id: string, unread?: number) {
  const readAt = new Date().toISOString();
  const items = inbox.items.map(item =>
    !item.readAt && (id === "all" || item.id === id) ? { ...item, readAt } : item,
  );
  const changed = inbox.items.some((item, i) => item !== items[i]);
  return {
    ...inbox, items,
    unread: unread ?? (id === "all" ? 0 : Math.max(0, inbox.unread - Number(changed))),
  };
}

export function NotificationsPanel() {
  const [inbox, setInbox] = useState<Inbox>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const revision = useRef(0);

  async function refresh(before?: string) {
    const current = ++revision.current;
    if (before) setBusy(true);
    try {
      const data = await loadInbox(before);
      if (current !== revision.current) return;
      setInbox(prev => before && prev ? { ...data, items: [...prev.items, ...data.items] } : data);
      setError("");
    } catch {
      setError("Couldn’t load notifications. Check your connection and try again.");
    } finally {
      if (before) setBusy(false);
    }
  }

  useUserSocket(({ item, readId, unread }) => {
    if (inbox) revision.current++;
    setInbox(prev => {
      if (!prev) return prev;
      if (readId) return read(prev, readId, unread);
      if (!item) return { ...prev, unread };
      return { ...prev, unread, items: [item, ...prev.items.filter(i => i.id !== item.id)] };
    });
  }, refresh);

  async function save(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    setFeedback("");
    try {
      await ensureCsrf();
      await action();
      revision.current++;
    } catch {
      setError("Couldn’t save your change. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  function markRead(id: string) {
    return save(async () => {
      if (id === "all") await markAllNotificationsRead();
      else await markNotificationRead(id);
      setInbox(prev => prev && read(prev, id));
    });
  }

  function toggle(channel: keyof Inbox["preferences"], enabled: boolean) {
    return save(async () => {
      await updateProfile({ notificationPreferences: { [channel]: enabled } });
      setInbox(prev => prev && { ...prev, preferences: { ...prev.preferences, [channel]: enabled } });
      setFeedback("Preferences saved.");
    });
  }

  const warning = error && (
    <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose/30 p-4 text-sm text-rose">
      {error}
      <Button variant="ghost" size="xs" onClick={() => refresh()}>Refresh inbox</Button>
    </div>
  );

  if (!inbox) return warning || (
    <div role="status" className="space-y-3">
      <span className="sr-only">Loading notifications</span>
      {[0, 1, 2, 3].map(i => (
        <div key={i} className="h-20 rounded-xl bg-surface motion-safe:animate-pulse" />
      ))}
    </div>
  );

  const { unread, items, preferences } = inbox;
  return (
    <div>
      <section aria-label="Notification preferences" className="mb-6 rounded-xl border border-line bg-ink-2 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-paper">Delivery preferences</h2>
          <div className="flex flex-wrap gap-4">
            {(["inApp", "email"] as const).map(channel => {
              const Icon = channel === "inApp" ? BellRing : Mail;
              return (
                <label key={channel} className="flex min-h-10 cursor-pointer items-center gap-2 text-sm font-medium">
                  <Icon aria-hidden className="size-4 text-mist" />
                  {channel === "inApp" ? "In-app" : "Email"}
                  <input
                    type="checkbox"
                    role="switch"
                    className="size-4 cursor-pointer accent-accent"
                    checked={preferences[channel]}
                    disabled={busy}
                    onChange={event => toggle(channel, event.target.checked)}
                  />
                </label>
              );
            })}
          </div>
        </div>
        <p className="mt-1 text-sm leading-relaxed text-mist">
          Choose where to receive alerts and draw reminders. Verification and password reset emails always go to your account address.
        </p>
        <p role="status" className="text-sm text-accent">{feedback}</p>
      </section>
      {warning}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 aria-live="polite" className="font-semibold">{unread} unread</h2>
        <Button variant="secondary" size="sm" onClick={() => markRead("all")} disabled={busy || unread === 0}>
          <CheckCheck className="h-4 w-4" />
          Mark all read
        </Button>
      </div>
      {!items.length && (
        <EmptyState
          icon={BellRing}
          title="No notifications yet"
          description={preferences.inApp ? "Account alerts, table updates and draw results will appear here." : "Turn on in-app delivery to see new alerts here."}
        />
      )}
      <ul className="divide-y divide-line overflow-hidden rounded-xl bg-ink-2">
        {items.map((item) => (
          <li
            key={item.id}
            className={`p-4 sm:p-5 ${item.readAt ? "" : "bg-accent/5"}`}
          >
            <div className="flex items-start gap-3">
              <span
                className={`mt-2 inline-flex size-2 shrink-0 rounded-full ${
                  item.readAt ? "bg-mist/40" : "bg-accent"
                }`}
              />
              <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={toneByCategory[item.category]}>{item.category}</Badge>
                  <time dateTime={item.createdAt} className="text-xs text-mist">{formatDateTime(item.createdAt)}</time>
                </div>
                <h3 className="mt-2 text-base font-semibold text-paper">{item.title}</h3>
                <p className="mt-1 text-sm leading-relaxed whitespace-pre-line text-mist">{item.body}</p>
                {(item.href || !item.readAt) && (
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                    {item.href && (
                      <Link href={item.href} className="inline-flex min-h-9 items-center gap-1 text-sm font-medium text-accent hover:underline">
                        Open <ArrowUpRight aria-hidden className="size-4" />
                        <span className="sr-only">{item.title}</span>
                      </Link>
                    )}
                    {!item.readAt && (
                      <Button variant="ghost" size="xs" className="ml-auto" disabled={busy} onClick={() => markRead(item.id)}>
                        Mark read <span className="sr-only">{item.title}</span>
                      </Button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </li>
        ))}
      </ul>
      {inbox.next && (
        <Button variant="secondary" disabled={busy} className="mt-4" onClick={() => refresh(inbox.next ?? undefined)}>
          Load older notifications
        </Button>
      )}
    </div>
  );
}
