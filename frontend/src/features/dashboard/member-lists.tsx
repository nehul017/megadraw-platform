import { LogIn, ShieldCheck, Table2, UserRound } from "lucide-react";
import Link from "next/link";
import { NumberBall } from "@/components/casino/number-ball";
import { SeatMeter } from "@/components/casino/seat-meter";
import { RoomImage } from "@/components/casino/table-poster";
import { StatusBadge } from "@/components/tables/status-badge";
import { Badge } from "@/components/ui/badge";
import { FriendlyDate } from "@/components/ui/friendly-date";
import { formatDateTime } from "@/lib/format";
import { roomOf } from "@/lib/rooms";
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
  "support.created": "Sent a help ticket",
  "table.join": "Joined a table",
  "table.leave": "Left a table",
};

export function ActivityList({ items }: { items: MemberActivity[] }) {
  if (!items.length) return <p className="py-5 text-mist">No account activity yet.</p>;
  return (
    <ol className="divide-y">
      {items.map((event) => {
        const Icon = event.action.startsWith("table.") ? Table2 :
          event.action.startsWith("auth.") ? LogIn : UserRound;
        return (
          <li key={event.id} className="flex items-center gap-3.5 py-3.5">
            <span className="grid size-10 shrink-0 place-items-center rounded-lg border bg-black/30 text-gold"><Icon className="size-4.5" aria-hidden /></span>
            <div className="flex flex-1 flex-wrap items-baseline justify-between gap-x-4">
              <span className="font-semibold first-letter:uppercase">{activityLabels[event.action] ?? event.action.replace(/[._]/g, " ")}</span>
              <time className="text-sm text-mist" dateTime={event.createdAt}>{formatDateTime(event.createdAt)}</time>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function ResultsList({ items, compact = false }: { items: MemberResult[]; compact?: boolean }) {
  if (!items.length) return <p className="casino-panel rounded-xl p-5 text-mist">Your results appear here after a draw is posted.</p>;
  return (
    <ul className="space-y-3">
      {items.map((item) => {
        const won = item.placement !== null;
        return (
          <li key={item.id} className={`flex flex-wrap items-center gap-x-5 gap-y-3 rounded-xl border p-4 sm:p-5 ${won ? "room-felt border-gold-bright/70" : "casino-panel"}`}>
            {won ? <NumberBall placement={item.placement!} size={compact ? 52 : 68} />
              : <span aria-hidden className="grid size-13 shrink-0 place-items-center rounded-full border-2 border-dashed border-line text-mist"><Table2 className="size-5" /></span>}
            <div className="min-w-0 flex-1 basis-48 wrap-anywhere">
              <p className="type-table-title">{item.tableName}</p>
              <p className="mt-1 text-paper/75">{item.drawIdentifier}, {formatDateTime(item.publishedAt)}</p>
              {!compact && <p className="mt-0.5 text-sm text-paper/65">
                {item.verifiedAt ? `Checked before posting, ${formatDateTime(item.verifiedAt)}` : "No check recorded"}
              </p>}
              {!compact && item.snapshotHash && (
                <details className="mt-1 max-w-lg text-sm text-paper/75">
                  <summary className="inline-flex min-h-9 items-center underline underline-offset-4">Technical record</summary>
                  <code className="mt-1 block text-xs break-all">{item.snapshotHash}</code>
                </details>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              {won ? <Badge tone="gold" className="px-3 py-2 text-base">You won, place #{item.placement}</Badge> : <Badge>Not selected this time</Badge>}
              <Link href={`/draws/${item.id}#verify`}
                aria-label={`Verify draw ${item.drawIdentifier}`}
                className="inline-flex min-h-11 items-center gap-1.5 font-bold text-gold-bright hover:underline">
                <ShieldCheck className="size-4.5" aria-hidden /> Check result
              </Link>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/** A seat you hold: room picture, seat count and draw time on one card. */
export function MemberTable({ table, joinedAt, withdrawn }: {
  table: PublicTable;
  joinedAt?: string;
  withdrawn?: boolean;
}) {
  const archived = table.status === "cancelled" || table.status === "draft";
  const title = <span className="type-table-title wrap-anywhere">{table.name}</span>;
  return (
    <article data-room={roomOf(table)} className={`poster room-frame grid grid-cols-[7rem_minmax(0,1fr)] rounded-xl sm:grid-cols-[10rem_minmax(0,1fr)] ${withdrawn || archived ? "opacity-70" : ""}`}>
      <div className="relative overflow-hidden">
        <RoomImage table={table} sizes="20rem" className="object-[50%_55%]" />
        <div aria-hidden className="absolute inset-0 bg-[linear-gradient(90deg,transparent_40%,var(--room-deep))]" />
      </div>
      <div className="flex min-w-0 flex-col p-4 sm:p-5">
        <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1">
          {withdrawn ? <Badge tone="slate">You left</Badge>
            : table.status === "open" || table.status === "almost_full" ? <Badge tone="emerald" pulse>You’re in</Badge>
            : <StatusBadge status={table.status} />}
          <span className="text-sm text-paper/70">{table.winnerCount} winner{table.winnerCount === 1 ? "" : "s"}</span>
        </div>
        {archived ? title : (
          <Link href={`/tables/${table.slug}`} className="after:absolute after:inset-0 hover:text-gold-bright">{title}</Link>
        )}
        <p className="mt-1 font-semibold">Draw: <FriendlyDate value={table.drawScheduledAt} /></p>
        {joinedAt && <p className="text-sm text-paper/65">Joined {formatDateTime(joinedAt)}</p>}
        <SeatMeter taken={table.currentParticipants} capacity={table.maxParticipants} className="mt-4" />
      </div>
    </article>
  );
}
