import { KeyRound, Monitor, ShieldCheck, UserRoundX, MailQuestion } from "lucide-react";
import Link from "next/link";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { StatCard } from "@/components/ui/stat-card";
import { requireAdminUser } from "@/features/admin/admin-gate";
import { adminSidebarFor } from "@/features/admin/admin-sidebar";
import { formatDateTime } from "@/lib/format";
import { apiRequest } from "@/services/api";
import type { SecurityOverview } from "@/types/admin";
import type { ApiSuccess } from "@/types/api";

export const metadata = { title: "Admin · Security" };
export const dynamic = "force-dynamic";

export default async function AdminSecurity() {
  const actor = await requireAdminUser("/admin/security");
  const { data } = await apiRequest<ApiSuccess<SecurityOverview>>("/admin/security", {
    session: true,
  });
  return (
    <DashboardShell
      title="Security"
      badge="Access control"
      description="Review session activity, account restrictions and recent access changes."
      items={adminSidebarFor(actor.role)}
      variant="admin"
      icon={ShieldCheck}
      action={
        actor.role === "super_admin" && (
          <ButtonLink variant="violet" href="/admin/settings#security">
            Edit security policy
          </ButtonLink>
        )
      }
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Active sessions"
          value={data.activeSessions}
          icon={Monitor}
          tone="violet"
        />
        <Link href="/admin/audit-logs?action=auth.login_failed">
          <StatCard
            label="Failed logins"
            value={data.failedLogins}
            hint="Last 24 hours"
            icon={KeyRound}
            tone="gold"
          />
        </Link>
        <Link href="/admin/users?status=suspended">
          <StatCard
            label="Suspended"
            value={data.suspendedUsers}
            icon={UserRoundX}
            tone="slate"
          />
        </Link>
        <Link href="/admin/users?verification=unverified">
          <StatCard
            label="Unverified"
            value={data.unverifiedUsers}
            icon={MailQuestion}
            tone="violet"
          />
        </Link>
      </div>
      <section className="mt-5 rounded-2xl border border-accent-2/25 bg-accent-2/5 p-5">
        <h2 className="font-semibold">Email verification policy</h2>
        <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
          {(
            [
              ["Staff access", data.requireVerifiedStaff],
              ["Table participation", data.requireEmailVerification],
            ] as const
          ).map(([label, required]) => (
            <div
              key={label}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-ink-2 p-3"
            >
              <dt>{label}</dt>
              <dd>
                <Badge tone={required ? "emerald" : "gold"}>
                  {required ? "Required" : "Optional"}
                </Badge>
              </dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="card-elevated mt-5 rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">Latest security events</h2>
          <Link className="text-sm hover:underline" href="/admin/audit-logs">
            Full audit log →
          </Link>
        </div>
        {data.events.length === 0 && (
          <p className="mt-4 text-sm text-mist">No security events recorded.</p>
        )}
        <ul className="mt-3 divide-y divide-line">
          {data.events.map((event) => (
            <li
              key={event.id}
              className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm [overflow-wrap:anywhere]"
            >
              <div>
                <Link
                  className="hover:underline"
                  href={`/admin/audit-logs?action=${encodeURIComponent(event.action)}`}
                >
                  {event.action}
                </Link>
                {event.actorId && (
                  <Link
                    className="mt-1 block text-xs text-mist hover:underline"
                    href={`/admin/users/${event.actorId}`}
                  >
                    Actor · {event.actorId}
                  </Link>
                )}
              </div>
              <time dateTime={event.createdAt} className="text-xs text-mist">
                {formatDateTime(event.createdAt)}
              </time>
            </li>
          ))}
        </ul>
      </section>
    </DashboardShell>
  );
}
