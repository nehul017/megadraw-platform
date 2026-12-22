import { Users } from "lucide-react";
import Link from "next/link";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Badge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { SelectInput, TextInput } from "@/components/ui/field";
import { adminSidebarFor } from "@/features/admin/admin-sidebar";
import { requireAdminUser } from "@/features/admin/admin-gate";
import {
  AdminPagination,
  pageNumber,
  readParam,
  type SearchParams,
} from "@/features/admin/pagination";
import { formatDateTime } from "@/lib/format";
import { listAdminUsers } from "@/services/admin";
import type { UserRole } from "@/types/auth";

const roles: UserRole[] = ["user", "support", "moderator", "admin", "super_admin"];

export const metadata = { title: "Users" };
export const dynamic = "force-dynamic";

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const actor = await requireAdminUser("/admin/users");
  const query = await searchParams;
  const q = readParam(query.q);
  const role = roles.find((r) => r === query.role);
  const status = ["active", "suspended"].find((s) => s === query.status);
  const verification = ["verified", "unverified"].find((v) => v === query.verification);
  const options = {
    search: q,
    role,
    status,
    verification,
    page: pageNumber(query.page),
    pageSize: 20,
  };
  const data = await listAdminUsers(options);

  return (
    <DashboardShell
      title="Users"
      description="Find an account to review its access, verification and participation history."
      badge="Accounts"
      icon={Users}
      items={adminSidebarFor(actor.role)}
      variant="admin"
    >
      <form className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <TextInput
          type="search"
          name="q"
          maxLength={120}
          aria-label="Search users"
          placeholder="Search by name, email, or username"
          defaultValue={q}
          className="sm:col-span-2"
        />
        <SelectInput name="role" aria-label="Role" defaultValue={role || ""}>
          <option value="">All roles</option>
          {roles.map((r) => (
            <option key={r} value={r}>
              {r.replace("_", " ")}
            </option>
          ))}
        </SelectInput>
        <SelectInput name="status" aria-label="Status" defaultValue={status || ""}>
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
        </SelectInput>
        <SelectInput
          name="verification"
          aria-label="Verification"
          defaultValue={verification || ""}
        >
          <option value="">Any verification</option>
          <option value="verified">Verified</option>
          <option value="unverified">Unverified</option>
        </SelectInput>
        <div className="flex gap-2">
          <Button type="submit">
            Filter
          </Button>
          <ButtonLink variant="ghost" href="/admin/users">
            Clear
          </ButtonLink>
        </div>
      </form>

      <div className="desk-table casino-panel overflow-x-auto rounded-xl">
        <table className="block w-full text-sm xl:table">
          <thead className="hidden xl:table-header-group">
            <tr>
              <th>Name</th>
              <th>Role</th>
              <th>Status</th>
              <th>Last login</th>
              <th>Joined</th>
            </tr>
          </thead>
          <tbody className="block divide-y divide-line xl:table-row-group">
            {data.items.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-mist">
                  No matching users.
                </td>
              </tr>
            ) : (
              data.items.map((user) => (
                <tr
                  key={user.id}
                  className="grid grid-cols-2 items-center py-2 text-paper hover:bg-accent-2/5 xl:table-row"
                >
                  <td className="col-span-2 px-4 py-3 [overflow-wrap:anywhere]">
                    <Link
                      href={`/admin/users/${user.id}`}
                      className="font-semibold hover:underline"
                    >
                      {user.fullName}
                    </Link>
                    {user.username ? (
                      <p className="text-[0.8125rem] text-mist">@{user.username}</p>
                    ) : null}
                    <p className="text-[0.8125rem] text-mist">{user.email}</p>
                  </td>
                  <td className="px-4 py-3 capitalize">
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
                  </td>
                  <td className="space-x-1.5 px-4 py-3">
                    {user.isActive ? (
                      <Badge tone="emerald">Active</Badge>
                    ) : (
                      <Badge tone="rose">Suspended</Badge>
                    )}
                    {!user.emailVerified ? (
                      <Badge tone="gold">Unverified</Badge>
                    ) : (
                      <Badge tone="slate">Verified</Badge>
                    )}
                  </td>
                  <td className="px-4 py-3 text-mist">
                    <span className="block text-[0.8125rem] xl:hidden">Last login</span>
                    {user.lastLoginAt ? formatDateTime(user.lastLoginAt) : "—"}
                  </td>
                  <td className="px-4 py-3 text-mist">
                    <span className="block text-[0.8125rem] xl:hidden">Joined</span>
                    {formatDateTime(user.createdAt)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <AdminPagination
        pagination={data.pagination}
        path="/admin/users"
        filters={{ q, role, status, verification }}
      />
    </DashboardShell>
  );
}
