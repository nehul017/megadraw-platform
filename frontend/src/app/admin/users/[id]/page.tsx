import { User } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Badge } from "@/components/ui/badge";
import { adminSidebarFor } from "@/features/admin/admin-sidebar";
import { AuditEvents } from "@/features/admin/audit-events";
import { AdminPagination, pageNumber, type SearchParams } from "@/features/admin/pagination";
import { requireAdminUser } from "@/features/admin/admin-gate";
import { UserAdminActions } from "@/features/admin/user-admin-actions";
import { formatDateTime, initials } from "@/lib/format";
import { getAdminUser } from "@/services/admin";
import { ApiError } from "@/services/api-error";

export const metadata = { title: "Admin · User" };
export const dynamic = "force-dynamic";

export default async function AdminUserDetail({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const { id } = await params;
  const path = `/admin/users/${id}`;
  const actor = await requireAdminUser(path);
  if (!/^[a-f0-9]{24}$/i.test(id)) notFound();
  const query = await searchParams;
  const participationPage = pageNumber(query.participationPage);
  const winsPage = pageNumber(query.winsPage);

  let data;
  try {
    data = await getAdminUser(id, { participationPage, winsPage });
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }

  const { user, participations, wins, auditHistory } = data;
  const canManage =
    actor.id !== user.id &&
    user.role !== "super_admin" &&
    (actor.role === "super_admin" || (actor.role === "admin" && user.role === "user"));

  return (
    <DashboardShell
      title="Account details"
      description="Review the member’s access and activity across MegaDraw."
      badge="Users"
      icon={User}
      items={adminSidebarFor(actor.role)}
      action={
        <Link href="/admin/users" className="text-sm hover:underline">
          ← All users
        </Link>
      }
      variant="admin"
    >
      <div className="grid gap-5 xl:grid-cols-2">
        <section className="card-elevated rounded-2xl p-5 [overflow-wrap:anywhere]">
          <div className="flex flex-wrap items-center gap-4">
            <div className="font-display flex h-14 w-14 items-center justify-center rounded-2xl bg-accent-2/15 text-lg text-paper">
              {initials(user.fullName)}
            </div>
            <div>
              <h2 className="font-display text-xl text-paper">{user.fullName}</h2>
              <p className="text-sm text-mist">{user.email}</p>
              {user.username ? (
                <p className="text-sm text-mist">@{user.username}</p>
              ) : null}
            </div>
            <div className="ml-auto flex flex-col gap-2">
              <Badge
                tone={
                  user.role === "super_admin"
                    ? "gold"
                    : user.role === "admin"
                      ? "violet"
                      : "slate"
                }
              >
                {user.role.replace("_", " ")}
              </Badge>
              {user.isActive ? (
                <Badge tone="emerald">Active</Badge>
              ) : (
                <Badge tone="rose">Suspended</Badge>
              )}
            </div>
          </div>
          <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-2 text-xs text-mist">
            <div>
              <dt>Mobile</dt>
              <dd className="text-paper">{user.mobileNumber}</dd>
            </div>
            <div>
              <dt>Verified</dt>
              <dd className="text-paper">{user.emailVerified ? "Yes" : "No"}</dd>
            </div>
            <div>
              <dt>Joined</dt>
              <dd className="text-paper">{formatDateTime(user.createdAt)}</dd>
            </div>
            <div>
              <dt>Last login</dt>
              <dd className="text-paper">
                {user.lastLoginAt ? formatDateTime(user.lastLoginAt) : "—"}
              </dd>
            </div>
            <div>
              <dt>Last login IP</dt>
              <dd className="text-paper">{user.lastLoginIp || "—"}</dd>
            </div>
            {user.suspensionReason ? (
              <div className="col-span-2">
                <dt>Suspension reason</dt>
                <dd className="text-paper">{user.suspensionReason}</dd>
              </div>
            ) : null}
          </dl>
        </section>

        {canManage ? (
          <UserAdminActions
            userId={user.id}
            isActive={user.isActive}
            role={user.role}
            canAssignRoles={actor.role === "super_admin"}
            verified={user.emailVerified}
          />
        ) : (
          <p className="rounded-2xl border border-line bg-surface/50 p-5 text-sm text-mist">
            This account is read-only for your role. Staff cannot modify themselves or
            super admins.
          </p>
        )}
      </div>

      <section className="card-elevated mt-6 rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">Audit history</h2>
          <Link
            href={`/admin/audit-logs?userId=${user.id}`}
            className="text-xs hover:underline"
          >
            All {auditHistory.pagination.total} events →
          </Link>
        </div>
        <AuditEvents entries={auditHistory.items} />
      </section>

      <section id="participation" className="mt-6 card-elevated rounded-2xl p-6">
        <h3 className="font-display text-base text-paper">
          Participation history
        </h3>
        {participations.length === 0 ? (
          <p className="mt-3 text-sm text-mist">{participationPage > 1 ? "No entries on this page." : "No tables joined."}</p>
        ) : (
          <ul className="mt-3 divide-y divide-white/8">
            {participations.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 py-3">
                <div>
                  <Link
                    href={`/admin/tables/${p.tableId}`}
                    className="text-sm text-paper hover:text-accent"
                  >
                    {p.tableName}
                  </Link>
                  <p className="text-xs text-mist">Joined {formatDateTime(p.joinedAt)}</p>
                </div>
                <Badge tone={p.status === "active" ? "emerald" : "slate"}>
                  {p.status}
                </Badge>
              </li>
            ))}
          </ul>
        )}
        <AdminPagination path={path} pagination={data.participationPagination}
          pageKey="participationPage" label="Participation pages" anchor="participation"
          filters={{ winsPage: String(winsPage) }} />
      </section>

      <section id="wins" className="mt-6 card-elevated rounded-2xl p-6">
        <h3 className="font-display text-base text-paper">Winning history</h3>
        {wins.length === 0 ? (
          <p className="mt-3 text-sm text-mist">{winsPage > 1 ? "No wins on this page." : "No wins."}</p>
        ) : (
          <ul className="mt-3 divide-y divide-white/8">
            {wins.map((w) => (
              <li key={w.id} className="flex items-center justify-between gap-3 py-3">
                <div>
                  <p className="text-sm text-paper">
                    #{w.placement} in {w.tableName}
                  </p>
                  <Link
                    href={`/draws/${w.drawId}`}
                    className="font-mono text-xs text-accent hover:underline"
                  >
                    {w.drawIdentifier}
                  </Link>
                </div>
                <p className="text-xs text-mist">{formatDateTime(w.publishedAt)}</p>
              </li>
            ))}
          </ul>
        )}
        <AdminPagination path={path} pagination={data.winsPagination}
          pageKey="winsPage" label="Winning pages" anchor="wins"
          filters={{ participationPage: String(participationPage) }} />
      </section>
    </DashboardShell>
  );
}
