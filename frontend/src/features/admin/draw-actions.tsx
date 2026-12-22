"use client";

import { ArrowUpRight, CheckCheck, Dice6, Send, XCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { cancelAdminDraw, executeAdminDraw, publishAdminDraw } from "@/services/admin";
import { apiRequest, ApiError } from "@/services/api";
import { ensureCsrf } from "@/services/auth";
import type { ApiSuccess } from "@/types/api";
import type { VerificationReport } from "@/types/table";

type Action = "execute" | "verify" | "publish" | "cancel";
type Props = {
  drawId: string;
  status: string;
  canWrite?: boolean;
  verified?: boolean;
  ready?: boolean;
};

export function DrawActions({ drawId, status, canWrite, verified, ready }: Props) {
  const router = useRouter();
  const [confirm, setConfirm] = useState<Action | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [reason, setReason] = useState("");

  if (canWrite === undefined) {
    return (
      <Link href={`/admin/draws/${drawId}`} className="inline-flex items-center gap-1 text-sm text-accent hover:underline">
        Review <ArrowUpRight className="size-4" />
      </Link>
    );
  }
  if (!canWrite || !["scheduled", "processing"].includes(status)) return null;

  async function run(action: Action) {
    setPending(true);
    setError("");
    setMessage("");
    try {
      await ensureCsrf();
      if (action === "execute") {
        await executeAdminDraw(drawId);
        setMessage("Snapshot frozen. Verify the result before publication.");
      } else if (action === "verify") {
        const { data } = await apiRequest<ApiSuccess<{ report: VerificationReport }>>(
          `/admin/draws/${drawId}/verify`, { method: "POST" },
        );
        if (data.report.verified) setMessage(data.report.reason);
        else setError(data.report.reason);
      } else if (action === "publish") {
        await publishAdminDraw(drawId);
      } else {
        await cancelAdminDraw(drawId, reason.trim());
      }
      setConfirm(null);
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not update this draw. Refresh and retry.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-3">
      {confirm ? (
        <div className="space-y-3 rounded-xl border border-line bg-ink-2 p-4 text-sm">
          {confirm === "cancel" ? (
            <label className="block">
              Cancellation reason, visible in the audit log
              <textarea value={reason} onChange={event => setReason(event.target.value)} minLength={3}
                maxLength={240} rows={3} required placeholder="Why must this draw be cancelled?"
                className="mt-2 block w-full rounded-xl border border-line bg-ink p-3" />
              <span className="text-[0.8125rem] text-mist">This also cancels the table. You cannot undo this.</span>
            </label>
          ) : (
            <p>Publish the final placements and reveal the seed? Results cannot be changed or withdrawn.</p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button size="sm" disabled={pending || (confirm === "cancel" && reason.trim().length < 3)}
              variant={confirm === "cancel" ? "danger" : "gold"} onClick={() => run(confirm)}>
              {confirm === "cancel" ? "Confirm cancellation" : "Confirm publication"}
            </Button>
            <Button size="sm" variant="secondary" disabled={pending} onClick={() => setConfirm(null)}>Go back</Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {status === "scheduled" ? (
            <Button size="sm" disabled={pending || !ready} onClick={() => run("execute")}>
              <Dice6 className="size-4" /> Execute draw
            </Button>
          ) : (
            <>
              <Button size="sm" variant="secondary" disabled={pending} onClick={() => run("verify")}>
                <CheckCheck className="size-4" /> {verified ? "Re-check" : "Verify result"}
              </Button>
              <Button size="sm" variant="gold" disabled={pending || !verified} onClick={() => setConfirm("publish")}>
                <Send className="size-4" /> Publish
              </Button>
            </>
          )}
          <Button size="sm" variant="danger" disabled={pending} onClick={() => setConfirm("cancel")}>
            <XCircle className="size-4" /> Cancel draw
          </Button>
        </div>
      )}
      {error && <p role="alert" className="text-sm text-rose">{error}</p>}
      {(pending || message) && <p role="status" className="text-sm text-accent">{pending ? "Working…" : message}</p>}
    </div>
  );
}
