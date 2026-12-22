"use client";

import { Download, RefreshCw, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { getDrawVerification } from "@/services/tables";
import type { PublicDraw, PublicWinner } from "@/types/table";
import { replayInBrowser, type Proof } from "./replay";

export function VerificationBlock({ draw, results }: { draw: PublicDraw; results: PublicWinner[] }) {
  const [check, setCheck] = useState<{ report: Proof; local: boolean | null } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    async function verify() {
      const report = await getDrawVerification(draw.id) as Proof;
      const local = window.crypto.subtle ? await replayInBrowser(report, draw, results) : null;
      if (active) setCheck({ report, local });
    }
    verify().catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [attempt, draw, results]);

  function download() {
    if (!check) return;
    const url = URL.createObjectURL(new Blob([JSON.stringify(check.report, null, 2)], { type: "application/json" }));
    const link = document.createElement("a");
    link.download = `${draw.identifier}.json`;
    link.href = url;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const verified = check?.local && check.report.verified;
  return (
    <section id="verify" className="casino-panel scroll-mt-24 space-y-4 rounded-xl p-5 sm:p-6">
      <h2 className="flex items-center gap-2 type-section">
        <ShieldCheck className="size-6 text-accent" aria-hidden /> Check this draw yourself
      </h2>
      <p className="max-w-prose leading-7 text-mist">
        Your own browser repeats the draw from the published record and compares every winner. It uses SHA-256 and HMAC-SHA256.
      </p>
      <div role="status" className="rounded-lg border bg-black/30 px-4 py-3.5 text-base">
        {error ? <p className="text-rose">Verification unavailable. Try again.</p>
          : !check ? "Checking the published proof…"
          : check.local === null ? <p className="text-gold">Local verification requires HTTPS or localhost.</p>
          : verified ? <p className="font-bold text-accent">Verified in your browser. All {draw.winnerCount} {draw.winnerCount === 1 ? "placement matches" : "placements match"}.</p>
          : <p className="text-rose">Not verified. {check.report.verified ? "The local replay did not match." : check.report.reason}</p>}
      </div>
      {check && (
        <>
          <details className="rounded-lg border bg-black/25 px-4">
            <summary className="flex min-h-12 items-center font-semibold">Technical record</summary>
            <div className="pb-4 text-sm">
            <p className="text-mist">Snapshot hash for {check.report.participantsSnapshotCount} entries</p>
            <p className="mt-1 break-all font-mono">{check.report.participantsSnapshotHash}</p>
            <p className="mt-4 text-mist">Published indices, starting at zero</p>
            <p className="mt-1 max-h-28 overflow-auto font-mono">{check.report.storedWinners.join(", ")}</p>
            </div>
          </details>
          <details className="rounded-lg border bg-black/25 px-4">
            <summary className="flex min-h-12 items-center font-semibold">Anonymous entry list</summary>
            <ol start={0} className="mb-4 max-h-64 list-inside list-decimal space-y-2 overflow-auto font-mono text-xs">
              {check.report.snapshot.map((token, i) => <li className="break-all" key={i}>{token}</li>)}
            </ol>
          </details>
        </>
      )}
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" disabled={!check && !error} onClick={() => {
          setCheck(null); setError(false); setAttempt(value => value + 1);
        }}><RefreshCw className="size-4" /> Check again</Button>
        {check && <Button variant="outline" onClick={download}>
          <Download className="size-4" /> Download proof
        </Button>}
      </div>
    </section>
  );
}
