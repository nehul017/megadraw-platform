import { FileClock } from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Button, ButtonLink } from "@/components/ui/button";
import { Field, TextInput } from "@/components/ui/field";
import { adminSidebarFor } from "@/features/admin/admin-sidebar";
import { requireAdminUser } from "@/features/admin/admin-gate";
import { AuditEvents } from "@/features/admin/audit-events";
import {
  AdminPagination,
  pageNumber,
  readParam,
  type SearchParams,
} from "@/features/admin/pagination";
import { listAdminAuditLogs } from "@/services/admin";

export const metadata = { title: "Admin · Audit log" };
export const dynamic = "force-dynamic";

function idParam(value: SearchParams[string]) {
  const id = readParam(value);
  return /^[a-f0-9]{24}$/i.test(id) ? id : "";
}

function dateParam(value: SearchParams[string]) {
  const date = readParam(value);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) return "";
  return new Date(date).toISOString().startsWith(date) ? date : "";
}

export default async function AdminAuditLogs({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const actor = await requireAdminUser("/admin/audit-logs");
  const query = await searchParams;
  const filters = {
    action: readParam(query.action, 80),
    entityType: readParam(query.entityType, 40),
    entityId: readParam(query.entityId, 80),
    actorId: idParam(query.actorId),
    userId: idParam(query.userId),
    from: dateParam(query.from),
    to: dateParam(query.to),
  };
  const data = await listAdminAuditLogs({
    ...filters,
    page: pageNumber(query.page),
    pageSize: 25,
  });

  return (
    <DashboardShell
      title="Audit log"
      description="Review authentication, account changes and draw operations. Dates are inclusive in UTC."
      badge="Compliance"
      icon={FileClock}
      items={adminSidebarFor(actor.role)}
      variant="admin"
    >
      <form className="mb-5 grid items-end gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {(
          [
            ["action", "Action"],
            ["entityType", "Entity type"],
            ["entityId", "Entity ID"],
            ["actorId", "Actor ID"],
            ["userId", "User ID (actor or target)"],
            ["from", "From"],
            ["to", "To"],
          ] as const
        ).map(([name, label]) => (
          <Field key={name} label={label} htmlFor={name}>
            <TextInput
              id={name}
              name={name}
              defaultValue={filters[name]}
              type={name === "from" || name === "to" ? "date" : "text"}
              pattern={
                name === "actorId" || name === "userId" ? "[a-fA-F0-9]{24}" : undefined
              }
              maxLength={name === "entityType" ? 40 : 80}
            />
          </Field>
        ))}
        <div className="flex gap-2">
          <Button type="submit" variant="violet">
            Filter
          </Button>
          <ButtonLink href="/admin/audit-logs" variant="ghost">
            Clear
          </ButtonLink>
        </div>
      </form>
      <section className="card-elevated rounded-2xl px-5">
        <AuditEvents entries={data.items} />
      </section>
      <AdminPagination
        path="/admin/audit-logs"
        pagination={data.pagination}
        filters={filters}
      />
    </DashboardShell>
  );
}
