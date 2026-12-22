import { ArrowUpRight, CheckCircle2, LogIn, ShieldCheck, Table2, UserRound } from "lucide-react";
import Link from "next/link";
import { StatusBadge } from "@/components/tables/status-badge";
import { Badge } from "@/components/ui/badge";
import { ProgressBar } from "@/components/ui/progress-bar";
import { formatDateTime } from "@/lib/format";
import type { MemberActivity, MemberResult } from "@/services/me";
import type { PublicTable } from "@/types/table";

const activityLabels: Record<string, string> = {
  "auth.register": "Created your account",
  "auth.login": "Signed in",
  "auth.logout": "Signed out",
  "auth.refresh": "Session renewed",
  "auth.email_verify": "Verified your email",
  "auth.verification_resent": "Requested another verification email",
  "auth.password_reset": "Reset your password",
  "auth.reset_requested": "Requested a password reset",
  "auth.login_failed": "Sign-in attempt failed",
  "user.profile.update": "Updated your profile",
  "user.preferences.update": "Updated your preferences",
  "user.participation.pause": "Paused participation",
  "user.password.change": "Changed your password",
  "user.sessions.revoke_others": "Signed out other devices",
  "table.join": "Joined a table",
  "table.leave": "Left a table",
};

export function ActivityList({ items }: { items: MemberActivity[] }) {
  if (!items.length) return <p className="py-5 text-sm text-mist">No account activity yet.</p>;
  return (
    <ol className="divide-y text-sm">
      {items.map((event) => {
        const Icon = event.action.startsWith("table.") ? Table2 :
          event.action.startsWith("auth.") ? LogIn : UserRound;
        return (
          <li key={event.id} className="flex items-center gap-3 py-4">
            <span className="rounded-xl bg-ink-2 p-2 text-mist"><Icon size={16} /></span>
            <div className="flex flex-1 flex-wrap items-center justify-between gap-1">
              <span className="first-letter:uppercase">{activityLabels[event.action] ?? event.action.replace(/[._]/g, " ")}</span>
              <time className="text-xs text-mist" dateTime={event.createdAt}>{formatDateTime(event.createdAt)}</time>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function ResultsList({ items, compact = false }: { items: MemberResult[]; compact?: boolean }) {
  if (!items.length) return <p className="py-5 text-sm text-mist">Your results will appear after a draw is published.</p>;
  return (
    <ul className="divide-y">
      {items.map((item) => (
        <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-4 text-sm">
          <div className="min-w-0 [overflow-wrap:anywhere]">
            <p className="font-semibold">{item.tableName}</p>
            <p className="mt-1 text-xs text-mist">{item.drawIdentifier} · {formatDateTime(item.publishedAt)}</p>
            {!compact && <p className="mt-1 text-xs text-mist">
              {item.verifiedAt ? `Verified before publication · ${formatDateTime(item.verifiedAt)}` : "No verification recorded"}
            </p>}
            {!compact && item.snapshotHash && (
              <details className="mt-2 max-w-sm text-xs text-mist">
                <summary>Snapshot hash</summary>
                <code className="mt-2 block break-all">{item.snapshotHash}</code>
              </details>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {item.placement !== null ? (
              <Badge tone="gold"><CheckCircle2 size={13} /> Won · #{item.placement}</Badge>
            ) : <Badge>Not selected</Badge>}
            <Link href={`/draws/${item.id}#verify`}
              aria-label={`Verify draw ${item.drawIdentifier}`}
              className="inline-flex min-h-9 items-center gap-1.5 font-medium text-accent hover:underline">
              <ShieldCheck size={16} /> Verify
            </Link>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function MemberTable({ table, joinedAt, withdrawn }: {
  table: PublicTable;
  joinedAt?: string;
  withdrawn?: boolean;
}) {
  const archived = table.status === "cancelled" || table.status === "draft";
  const title = <span className="font-semibold [overflow-wrap:anywhere]">{table.name}</span>;
  return (
    <article className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {withdrawn ? <Badge tone="slate">Withdrawn</Badge> : <StatusBadge status={table.status} />}
        <span className="text-xs text-mist">{table.winnerCount} winner{table.winnerCount === 1 ? "" : "s"}</span>
      </div>
      <div className="flex-1">
        {archived ? title : (
          <Link href={`/tables/${table.slug}`} className="inline-flex max-w-full items-center gap-2 hover:text-accent">
            {title}<ArrowUpRight className="size-4 shrink-0 text-mist" />
          </Link>
        )}
        <p className="mt-1 text-sm text-mist">Draw · {formatDateTime(table.drawScheduledAt)}</p>
        {joinedAt && <p className="mt-1 text-xs text-mist">Joined · {formatDateTime(joinedAt)}</p>}
      </div>
      <div>
        <p className="mb-2 text-xs text-mist">{table.currentParticipants} / {table.maxParticipants} participants</p>
        <ProgressBar value={table.currentParticipants} max={table.maxParticipants} tone={archived || withdrawn ? "violet" : "emerald"} />
      </div>
    </article>
  );
}
