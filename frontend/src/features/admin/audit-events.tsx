import Link from "next/link";
import { formatDateTime } from "@/lib/format";
import type { AuditLogEntry } from "@/types/admin";

export function AuditEvents({ entries }: { entries: AuditLogEntry[] }) {
  if (!entries.length)
    return <p className="py-5 text-sm text-mist">No matching audit events.</p>;
  return (
    <ol className="divide-y divide-line">
      {entries.map((entry) => (
        <li key={entry.id} className="py-4 text-sm [overflow-wrap:anywhere]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Link
              href={`/admin/audit-logs?action=${encodeURIComponent(entry.action)}`}
              className="rounded-lg bg-accent-2/15 px-2 py-1 font-medium text-paper hover:underline"
            >
              {entry.action}
            </Link>
            <time dateTime={entry.createdAt} className="text-[0.8125rem] text-mist">
              {formatDateTime(entry.createdAt)}
            </time>
          </div>
          <dl className="mt-3 grid gap-2 text-[0.8125rem] sm:grid-cols-[1fr_1fr_0.6fr]">
            <div>
              <dt className="text-mist">Actor</dt>
              <dd>
                {entry.actorId ? (
                  <Link
                    className="hover:underline"
                    href={`/admin/users/${entry.actorId}`}
                  >
                    {entry.actorId}
                  </Link>
                ) : (
                  "No account"
                )}
              </dd>
            </div>
            <div>
              <dt className="text-mist">{entry.entityType}</dt>
              <dd>{entry.entityId || "—"}</dd>
            </div>
            <div>
              <dt className="text-mist">IP</dt>
              <dd>{entry.ip || "—"}</dd>
            </div>
          </dl>
          <details className="mt-3 text-[0.8125rem] text-mist">
            <summary>Event details</summary>
            <p className="my-2">{entry.userAgent || "No user agent"}</p>
            <pre className="whitespace-pre-wrap rounded-lg bg-ink-2 p-3 text-paper">
              {JSON.stringify(entry.metadata ?? {}, null, 2)}
            </pre>
          </details>
        </li>
      ))}
    </ol>
  );
}
