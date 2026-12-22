"use client";

import { SystemState } from "@/components/content/system-state";
import { Button, ButtonLink } from "@/components/ui/button";

export default function DashboardError({ reset }: { reset: () => void }) {
  return (
    <div role="alert">
      <SystemState code="500">
        <Button onClick={reset}>Try again</Button>
        <ButtonLink href="/dashboard" variant="secondary">My lobby</ButtonLink>
      </SystemState>
    </div>
  );
}
