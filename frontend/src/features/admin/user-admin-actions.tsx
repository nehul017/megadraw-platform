"use client";

import { ShieldAlert, ShieldCheck, UserCog } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, SelectInput, TextInput } from "@/components/ui/field";
import { FormStatus } from "@/features/auth/form-status";
import { ApiError } from "@/services/api-error";
import { updateAdminUser } from "@/services/admin";
import { ensureCsrf } from "@/services/auth";
import type { UserRole } from "@/types/auth";

const roles: UserRole[] = ["user", "support", "moderator", "admin"];

export function UserAdminActions({
  userId,
  isActive,
  role,
  canAssignRoles,
  verified,
}: {
  userId: string;
  isActive: boolean;
  role: UserRole;
  canAssignRoles: boolean;
  verified: boolean;
}) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [pending, setPending] = useState(false);
  const [selectedRole, setSelectedRole] = useState<UserRole>(role);

  const [reason, setReason] = useState("");

  async function run(fn: () => Promise<unknown>, message: string) {
    setPending(true);
    setError("");
    setSuccess("");
    try {
      await ensureCsrf();
      await fn();
      setReason("");
      setSuccess(message);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Action failed.");
    } finally {
      setPending(false);
    }
  }

  async function toggleActive() {
    if (isActive) {
      if (reason.trim().length < 3) return;
      await run(
        () =>
          updateAdminUser(userId, { isActive: false, suspensionReason: reason.trim() }),
        "Account suspended.",
      );
    } else {
      await run(
        () => updateAdminUser(userId, { isActive: true }),
        "Account reactivated.",
      );
    }
  }

  async function changeRole() {
    if (selectedRole === role) return;
    await run(
      () => updateAdminUser(userId, { role: selectedRole }),
      `Role updated to ${selectedRole}.`,
    );
  }

  return (
    <div className="card-elevated space-y-4 rounded-2xl p-6">
      <div className="flex items-center gap-2">
        <UserCog className="h-4 w-4 text-accent-2" />
        <h3 className="font-display text-base text-paper">Administration</h3>
      </div>
      <p className="text-xs text-mist">
        Suspending this account or changing its role signs it out on all devices.
      </p>
      {isActive && (
        <Field label="Suspension reason" htmlFor="suspension-reason">
          <TextInput
            id="suspension-reason"
            maxLength={240}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="At least three characters"
          />
        </Field>
      )}
      <div className="flex flex-wrap gap-2">
        <Button
          variant={isActive ? "danger" : "primary"}
          size="sm"
          onClick={toggleActive}
          disabled={pending || (isActive && reason.trim().length < 3)}
        >
          {isActive ? (
            <>
              <ShieldAlert className="h-4 w-4" />
              Suspend account
            </>
          ) : (
            <>
              <ShieldCheck className="h-4 w-4" />
              Reactivate
            </>
          )}
        </Button>
      </div>
      {canAssignRoles && (
        <div className="flex flex-wrap items-end gap-3 border-t border-line pt-4">
          <div className="min-w-[150px] flex-1">
            <label className="text-xs text-mist" htmlFor="role">
              Role
            </label>
            <SelectInput
              id="role"
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value as UserRole)}
              className="mt-1"
            >
              {roles.map((r) => (
                <option key={r} value={r} disabled={!verified && r !== "user"}>
                  {r.replace("_", " ")}
                </option>
              ))}
            </SelectInput>
          </div>
          <Button
            variant="violet"
            size="sm"
            onClick={changeRole}
            disabled={pending || selectedRole === role}
          >
            Update role
          </Button>
          {!verified && (
            <p className="text-xs text-mist">
              Only verified accounts can receive staff roles.
            </p>
          )}
        </div>
      )}
      {error ? <FormStatus tone="error" message={error} /> : null}
      {success ? <FormStatus tone="success" message={success} /> : null}
    </div>
  );
}
