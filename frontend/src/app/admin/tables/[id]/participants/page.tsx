import { Users } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { TableTabs } from "@/components/desk/table-tabs";
import { Badge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { requireAdminUser } from "@/features/admin/admin-gate";
import { adminSidebarFor } from "@/features/admin/admin-sidebar";
import { ReleaseSeat } from "@/features/admin/release-seat";
import { TablePagination, filterStyle, type TableQuery } from "@/features/tables/table-filters";
import { formatDateTime } from "@/lib/format";
import { getAdminParticipants } from "@/services/admin";
import { ApiError } from "@/services/api-error";

export const metadata = { title: "Table participants" };
export const dynamic = "force-dynamic";

export default async function ParticipantsPage({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<TableQuery>;
}) {
  const { id } = await params;
  if (!/^[a-f0-9]{24}$/i.test(id)) notFound();
  const path = `/admin/tables/${id}/participants`;
  const user = await requireAdminUser(path);
  if (!["admin", "super_admin"].includes(user.role)) redirect(`/admin/tables/${id}`);
  const { q, page, status } = await searchParams;
  const query = {
    q: typeof q === "string" ? q.trim().slice(0, 120) : "",
    status: status === "withdrawn" || status === "active" ? status : "",
  };
  const { table, items, pagination } = await getAdminParticipants(id, {
    page: typeof page === "string" && /^[1-9]\d{0,5}$/.test(page) ? Number(page) : 1,
    search: query.q, status: query.status,
  }).catch((error) => {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  });

  return (
    <DashboardShell title={table.name} icon={Users} badge="Participants" variant="admin"
      items={adminSidebarFor(user.role)}
      action={<ButtonLink href={`/admin/tables/${id}`} size="sm" variant="secondary">Back to table</ButtonLink>}
      description={`${table.currentParticipants} of ${table.maxParticipants} seats filled, ${pagination.total} matching records`}>
      <TableTabs id={id} participants={true} bids={table.economy?.bidding.enabled} />
      <form action={path} key={JSON.stringify(query)} className="mb-5 flex flex-wrap items-center gap-3">
        <input className={`${filterStyle} w-full flex-auto sm:w-auto`} aria-label="Search participants"
          type="search" name="q" defaultValue={query.q} maxLength={120} placeholder="Search by name or email" />
        <select className={filterStyle} name="status" defaultValue={query.status} aria-label="Participation status">
          <option value="">All participants</option>
          <option value="active">Active</option>
          <option value="withdrawn">Withdrawn</option>
        </select>
        <Button type="submit">Apply</Button>
        <Link className="text-sm text-mist hover:text-paper" href={path}>Reset</Link>
      </form>
      <ul className="divide-y desk-table casino-panel overflow-x-auto rounded-xl">
        {!items.length && <li className="p-6 text-sm text-mist">No matching participants.</li>}
        {items.map((item) => (
          <li key={item.id} className="flex flex-wrap items-center justify-between gap-4 p-4 text-sm">
            <div className="min-w-0 flex-1 basis-44 wrap-anywhere">
              <Link href={`/admin/users/${item.userId}`} className="font-semibold hover:text-accent-soft">{item.fullName}</Link>
              <p className="mt-1 text-[0.8125rem] text-mist">{item.email}</p>
            </div>
            <div className="text-[0.8125rem] leading-5 text-mist">
              <p>Joined {formatDateTime(item.joinedAt)}</p>
              {item.withdrawnAt && <p>Left {formatDateTime(item.withdrawnAt)}</p>}
            </div>
            <Badge tone={item.status === "active" ? "emerald" : "slate"}>{item.status}</Badge>
            {item.canRelease && <ReleaseSeat table={id} participant={item.id} name={item.fullName} />}
          </li>
        ))}
      </ul>
      <TablePagination path={path} query={query} pagination={pagination} />
    </DashboardShell>
  );
}
