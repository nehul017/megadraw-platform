"use client";

import { SystemState } from "@/components/content/system-state";
import { Button } from "@/components/ui/button";

export default function ErrorPage({
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <SystemState code={typeof navigator !== "undefined" && navigator.onLine === false ? "offline" : "500"}>
      <Button onClick={() => retry()}>Try again</Button>
    </SystemState>
  );
}
