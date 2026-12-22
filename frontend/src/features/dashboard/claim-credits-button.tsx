"use client";

import { Gift } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { FormStatus } from "@/features/auth/form-status";
import { ApiError } from "@/services/api-error";
import { claimDemoCredits } from "@/services/finance";
import { credits } from "@/types/finance";

export function ClaimCreditsButton({ amount, enabled }: { amount: string; enabled: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [, startTransition] = useTransition();
  if (!enabled) return <p className="text-xs text-mist">Demo credit grants are turned off in this environment.</p>;

  async function claim() {
    setBusy(true);
    setMessage(null);
    try {
      const tx = await claimDemoCredits();
      setMessage({ tone: "success", text: `${credits(tx.amount)} demo credits added (${tx.reference}).` });
      startTransition(() => router.refresh());
    } catch (caught) {
      setMessage({ tone: "error", text: caught instanceof ApiError ? caught.message : "Could not add demo credits." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2" aria-live="polite">
      <Button variant="secondary" size="sm" disabled={busy} onClick={claim}>
        <Gift className="size-4" />{busy ? "Adding…" : `Claim ${credits(amount)} daily demo credits`}
      </Button>
      {message && <FormStatus tone={message.tone} message={message.text} />}
    </div>
  );
}
