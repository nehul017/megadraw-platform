"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { FormStatus } from "@/features/auth/form-status";
import { ApiError } from "@/services/api-error";
import { logoutAccount } from "@/services/auth";

export function LogoutConfirm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function confirm() {
    setPending(true);
    setError("");
    try {
      await logoutAccount();
      window.location.replace("/");
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Unable to log out.");
      setPending(false);
    }
  }

  return (
    <div className="space-y-5">
      {error ? <FormStatus tone="error" message={error} /> : null}
      <p className="text-[0.9375rem] text-mist">
        This ends the current session on this device. You can sign in again at any time.
      </p>
      <div className="flex flex-wrap gap-3">
        <Button onClick={confirm} variant="danger" disabled={pending}>
          {pending ? "Signing out…" : "Confirm logout"}
        </Button>
        <Button type="button" variant="secondary" onClick={() => router.back()}>
          Cancel
        </Button>
      </div>
    </div>
  );
}
