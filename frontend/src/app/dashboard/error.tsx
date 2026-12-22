"use client";

import { RefreshCw } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/button";

export default function DashboardError({ reset }: { reset: () => void }) {
  return (
    <main role="alert" className="wrap py-24 text-center">
      <h1 className="section-title">We couldn’t load this page</h1>
      <p className="mt-3 text-mist">Check your connection and try again.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Button onClick={reset}><RefreshCw size={16} /> Try again</Button>
        <ButtonLink href="/dashboard" variant="secondary">Dashboard</ButtonLink>
      </div>
    </main>
  );
}
