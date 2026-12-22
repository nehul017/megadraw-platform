"use client";

import { AccountForm } from "@/features/auth/account-form";

import { LogOut, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { PasswordField } from "@/features/auth/password-field";
import { FormStatus } from "@/features/auth/form-status";
import { ApiError } from "@/services/api-error";
import { changePassword, revokeOtherSessions } from "@/services/me";
import type { SessionItem } from "@/types/auth";

export function SecurityPanel({ sessions }: { sessions: SessionItem[] }) {
  const router = useRouter();
  const [pwError, setPwError] = useState("");
  const [pwSuccess, setPwSuccess] = useState("");
  const [pwPending, setPwPending] = useState(false);
  const [revokePending, setRevokePending] = useState(false);

  const [status, setStatus] = useState<{ message: string; tone: "error" | "success" }>();

  async function onChangePassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPwError("");
    setPwSuccess("");
    setPwPending(true);
    const form = new FormData(event.currentTarget);
    try {
      await changePassword({
        currentPassword: String(form.get("currentPassword") ?? ""),
        password: String(form.get("password") ?? ""),
        confirmPassword: String(form.get("confirmPassword") ?? ""),
      });
      setPwSuccess("Password updated. Sign in again with your new password.");
      (event.target as HTMLFormElement).reset();
      window.location.replace("/login?next=/dashboard/security");
    } catch (caught) {
      setPwError(caught instanceof ApiError ? caught.message : "Unable to change password.");
    } finally {
      setPwPending(false);
    }
  }

  async function onRevokeOthers() {
    setRevokePending(true);
    setStatus(undefined);
    try {
      await revokeOtherSessions();
      setStatus({ tone: "success", message: "Other devices signed out." });
      router.refresh();
    } catch (error) {
      setStatus({ tone: "error", message: error instanceof ApiError ? error.message : "Unable to sign out other devices." });
    } finally {
      setRevokePending(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Change password */}
      <section className="rounded-xl border border-line bg-surface p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-accent" />
          <h2 className="font-display text-base text-paper">Change password</h2>
        </div>
        <p className="mt-1 text-sm text-mist">
          Changing your password signs you out on all devices, including this one.
        </p>
        <AccountForm onSubmit={onChangePassword} className="mt-5 space-y-5">
          <PasswordField
            id="currentPassword"
            name="currentPassword"
            label="Current password"
            autoComplete="current-password"
          />
          <PasswordField
            id="password"
            name="password"
            label="New password"
            autoComplete="new-password"
            hint="At least 8 characters, including a letter and a number."
          />
          <PasswordField
            id="confirmPassword"
            name="confirmPassword"
            label="Confirm new password"
            autoComplete="new-password"
          />
          {pwError ? <FormStatus tone="error" message={pwError} /> : null}
          {pwSuccess ? <FormStatus tone="success" message={pwSuccess} /> : null}
          <div className="flex justify-end">
            <Button type="submit" disabled={pwPending}>
              {pwPending ? "Updating…" : "Update password"}
            </Button>
          </div>
        </AccountForm>
      </section>

      {/* Sessions */}
      <section className="rounded-xl border border-line bg-surface p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <LogOut className="h-4 w-4 text-accent" />
            <h2 className="font-display text-base text-paper">Active sessions</h2>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={onRevokeOthers}
            disabled={revokePending || sessions.filter((s) => !s.isCurrent).length === 0}
          >
            {revokePending ? "Signing out…" : "Sign out other devices"}
          </Button>
        </div>
        {status && <FormStatus {...status} className="mt-4" />}
        <ul className="mt-5 divide-y divide-white/8">
          {sessions.length === 0 ? (
            <li className="py-4 text-sm text-mist">No active sessions.</li>
          ) : (
            sessions.map((session) => (
              <li key={session.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0 flex-1 basis-72 [overflow-wrap:anywhere]">
                  <p className="text-sm text-paper">
                    {session.userAgent || "Unknown device"}
                    {session.isCurrent ? (
                      <span className="ml-2 rounded-full bg-accent/15 px-2 py-0.5 text-[10px] uppercase tracking-[0.14em] text-accent">
                        This device
                      </span>
                    ) : null}
                  </p>
                  <p className="text-xs text-mist">
                    IP {session.ip || "—"} · Started {new Date(session.createdAt).toUTCString()}
                  </p>
                </div>
                <p className="text-xs text-mist">
                  Expires {new Date(session.expiresAt).toUTCString()}
                </p>
              </li>
            ))
          )}
        </ul>
      </section>
    </div>
  );
}
