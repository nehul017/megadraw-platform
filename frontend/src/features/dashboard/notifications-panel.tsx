"use client";

import { ArrowUpRight, BellRing, CheckCheck, CircleUserRound, Info, Mail, ShieldAlert, Spade, Trophy, Tv } from "lucide-react";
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

const iconByCategory = {
  system: Info, account: CircleUserRound, table: Spade, draw: Tv, result: Trophy, security: ShieldAlert,
} as const;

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
    <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose/30 p-4 text-rose">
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
    <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_21rem]">
      <section aria-label="Notification preferences" className="casino-panel order-2 rounded-xl p-5 xl:sticky xl:top-24">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="type-section">How we reach you</h2>
          <div className="flex flex-wrap gap-4">
            {(["inApp", "email"] as const).map(channel => {
              const Icon = channel === "inApp" ? BellRing : Mail;
              return (
                <label key={channel} className="flex min-h-11 cursor-pointer items-center gap-2.5 font-semibold">
                  <Icon aria-hidden className="size-4 text-mist" />
                  {channel === "inApp" ? "In-app" : "Email"}
                  <input
                    type="checkbox"
                    role="switch"
                    className="size-5 cursor-pointer accent-gold"
                    checked={preferences[channel]}
                    disabled={busy}
                    onChange={event => toggle(channel, event.target.checked)}
                  />
                </label>
              );
            })}
          </div>
        </div>
        <p className="mt-2 leading-relaxed text-mist">
          Choose where to receive alerts and draw reminders. Verification and password reset emails always go to your account address.
        </p>
        <p role="status" className="mt-2 font-semibold text-accent">{feedback}</p>
      </section>
      <div className="min-w-0">
      {warning}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 aria-live="polite" className="type-section">{unread} unread</h2>
        <Button variant="outline" onClick={() => markRead("all")} disabled={busy || unread === 0}>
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
      <ul className="space-y-3">
        {items.map((item) => (
          <li
            key={item.id}
            className={`rounded-xl p-4 sm:p-5 ${item.readAt ? "casino-panel" : "room-felt border border-gold/50"}`}
          >
            <div className="flex items-start gap-3">
              {(() => { const Icon = iconByCategory[item.category]; return (
                <span aria-hidden className={`grid size-11 shrink-0 place-items-center rounded-full ${item.readAt ? "border bg-black/30 text-mist" : "brass"}`}><Icon className="size-5" /></span>
              ); })()}
              <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={toneByCategory[item.category]}>{item.category}</Badge>
                  <time dateTime={item.createdAt} className="text-sm text-paper/70">{formatDateTime(item.createdAt)}</time>
                </div>
                <h3 className="mt-2 text-lg leading-snug font-bold">{item.title}</h3>
                <p className="mt-1 leading-relaxed whitespace-pre-line text-paper/80">{item.body}</p>
                {(item.href || !item.readAt) && (
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                    {item.href && (
                      <Link href={item.href} className="inline-flex min-h-11 items-center gap-1 font-bold text-gold-bright hover:underline">
                        Open <ArrowUpRight aria-hidden className="size-4" />
                        <span className="sr-only">{item.title}</span>
                      </Link>
                    )}
                    {!item.readAt && (
                      <Button variant="ghost" size="sm" className="ml-auto" disabled={busy} onClick={() => markRead(item.id)}>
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
    </div>
  );
}
