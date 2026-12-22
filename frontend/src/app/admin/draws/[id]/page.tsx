import { Dice6, LockKeyhole, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Badge } from "@/components/ui/badge";
import { requireAdminUser } from "@/features/admin/admin-gate";
import { adminSidebarFor } from "@/features/admin/admin-sidebar";
import { DrawActions } from "@/features/admin/draw-actions";
import { DrawClock, WinnerReveal } from "@/features/draws/draw-stage";
import { VerificationBlock } from "@/features/draws/verification-report";
import { formatDateTime } from "@/lib/format";
import { apiRequest, ApiError } from "@/services/api";
import type { ApiSuccess } from "@/types/api";
import { SettleDrawButton } from "@/features/admin/finance-actions";
import { getPayoutDetail } from "@/services/finance";
import { credits } from "@/types/finance";
import type { DrawDetailData } from "@/types/table";

export const metadata = { title: "Review draw" };
export const dynamic = "force-dynamic";

type Detail = DrawDetailData & {
  draw: { verifiedAt: string | null };
  table: { registrationOpen: boolean; status: string } | null;
  cancellationReason: string | null;
  snapshot: string[];
  configuration?: { tableName:string; capacity:number; winnerCount:number; rules:string; registrationClosesAt:string } | null;
  logs: { id: string; at: string; actorId: string | null; action: string; reason: string | null }[];
};

export default async function ReviewDraw({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[a-f0-9]{24}$/i.test(id)) notFound();
  const user = await requireAdminUser(`/admin/draws/${id}`);
  const canWrite = user.role === "admin" || user.role === "super_admin";
  const { data } = await apiRequest<ApiSuccess<Detail>>(`/admin/draws/${id}`, { session: true }).catch(error => {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  });
  const { draw, table, results, snapshot, logs, cancellationReason } = data;
  const payout = canWrite ? await getPayoutDetail(id).catch(() => null) : null;
  const published = draw.status === "published";
  const closed = !!table && !table.registrationOpen && table.status === "closed";
  const ready = closed && new Date(draw.scheduledAt) <= new Date();
  return (
    <DashboardShell title={draw.tableName} badge="Draw review" icon={Dice6} variant="admin"
      items={adminSidebarFor(user.role)} description={draw.identifier}
      action={<Link href="/admin/draws" className="text-sm text-accent">All draws</Link>}>
      <div className="space-y-5">
        <section className="casino-panel space-y-5 rounded-xl p-5">
          <div className="flex flex-wrap items-center gap-3">
            <Badge tone={published ? "emerald" : draw.status === "cancelled" ? "rose" : "gold"}>{draw.status}</Badge>
            <span className="text-sm text-mist">{draw.winnerCount} placements, {draw.participantsSnapshotCount} frozen entries</span>
            {table && <Link href={`/admin/tables/${table.id}`} className="ml-auto text-sm text-accent">Table settings</Link>}
          </div>
          <ol className="grid gap-x-3 gap-y-4 sm:grid-cols-4">
            {([
              ["Scheduled", draw.scheduledAt, true], ["Executed", draw.executedAt, !!draw.executedAt],
              ["Verified", draw.verifiedAt, !!draw.verifiedAt], ["Published", draw.publishedAt, published],
            ] as const).map(([label, at, done], i) => (
              <li key={label} className={`border-t-4 pt-3 ${done ? "border-gold" : "border-line"}`}>
                <p className={`flex items-center gap-2 font-bold ${done ? "text-gold-bright" : "text-mist"}`}>
                  <span aria-hidden className={`grid size-6 place-items-center rounded-full text-sm ${done ? "brass" : "border border-line"}`}>{i + 1}</span>{label}
                </p>
                <p className="mt-1 text-sm text-mist">{at ? formatDateTime(at) : "Not yet"}</p>
              </li>
            ))}
          </ol>
          {["scheduled", "locked", "processing"].includes(draw.status) && <DrawClock draw={draw} live />}
          {draw.status === "scheduled" && <p className="text-sm text-mist">
            Registration: {closed ? "closed" : table?.status ?? "unavailable"}. Execution requires a closed table,
            the scheduled time and at least {draw.winnerCount} eligible entries.
          </p>}
          {draw.status === "processing" && <p className="flex items-center gap-2 text-sm text-mist">
            <ShieldCheck className="size-4 shrink-0 text-accent" />
            {draw.verifiedAt ? "Verification recorded. Publication will check the snapshot again."
              : "Verify the frozen result to enable publication. The seed and placements remain hidden."}
          </p>}
          {cancellationReason && <p className="break-words rounded-xl bg-rose/10 p-3 text-sm text-rose">Cancelled: {cancellationReason}</p>}
          <DrawActions drawId={id} status={draw.status} canWrite={canWrite} ready={ready} verified={!!draw.verifiedAt} />
          <Link href={`/draws/${id}`} className="block text-sm text-accent hover:underline">Open public draw</Link>
        </section>
        <section className="casino-panel rounded-xl p-5 space-y-4">
          <h2 className="flex items-center gap-2 text-lg font-bold"><LockKeyhole className="size-4 text-accent" /> Frozen snapshot</h2>
          {data.configuration && <section className="rounded-lg bg-ink-2 p-4 text-sm">
            <h3 className="font-medium">{data.configuration.tableName}, {data.configuration.capacity} seats, {data.configuration.winnerCount} winners</h3>
            <p className="mt-2 text-mist">Registration cutoff: {formatDateTime(data.configuration.registrationClosesAt)}</p>
            <p className="mt-2 whitespace-pre-line text-mist">{data.configuration.rules}</p>
          </section>}
          <dl className="space-y-3 text-[0.8125rem]">
            <div><dt className="text-mist">Seed commitment</dt><dd className="mt-1 break-all font-mono">{draw.seedCommitment}</dd></div>
            <div><dt className="text-mist">Snapshot SHA-256</dt><dd className="mt-1 break-all font-mono">{draw.participantsSnapshotHash || "Pending execution"}</dd></div>
            {published && <div><dt className="text-mist">Revealed seed</dt><dd className="mt-1 break-all font-mono">{draw.seedReveal}</dd></div>}
          </dl>
          {!!snapshot.length && (
            <details>
              <summary className="text-sm text-accent">Inspect {snapshot.length} anonymous entries</summary>
              <ol start={0} className="mt-3 max-h-64 list-inside list-decimal space-y-2 overflow-auto font-mono text-[0.8125rem]">
                {snapshot.map((token, i) => <li className="break-all" key={i}>{token}</li>)}
              </ol>
            </details>
          )}
        </section>
        {published && <>
          <section className="casino-panel rounded-xl p-5">
            <h2 className="mb-4 text-lg font-bold">Published placements</h2>
            <WinnerReveal draw={draw} results={results} />
          </section>
          <VerificationBlock draw={draw} results={results} />
        </>}
        {payout && (payout.settlement || data.economy?.enabled) && (
          <section className="rounded-xl border border-gold/25 bg-surface p-5">
            <h2 className="mb-3 text-lg font-bold">Demo-credit settlement</h2>
            {payout.settlement ? (
              <dl className="grid gap-3 text-sm sm:grid-cols-3 lg:grid-cols-6">
                <div><dt className="text-[0.8125rem] text-mist">Status</dt><dd className="font-semibold capitalize">{payout.settlement.status}</dd></div>
                <div><dt className="text-[0.8125rem] text-mist">Gross pool</dt><dd className="font-semibold">{credits(payout.settlement.grossPool)}</dd></div>
                <div><dt className="text-[0.8125rem] text-mist">Deduction</dt><dd className="font-semibold">{credits(payout.settlement.deduction)}</dd></div>
                <div><dt className="text-[0.8125rem] text-mist">Allocated</dt><dd className="font-semibold text-gold">{credits(payout.settlement.allocated)}</dd></div>
                <div><dt className="text-[0.8125rem] text-mist">Rounding</dt><dd className="font-semibold">{credits(payout.settlement.roundingRemainder)}</dd></div>
                <div><dt className="text-[0.8125rem] text-mist">Entries</dt><dd className="font-semibold">{payout.settlement.capturedEntries}/{payout.settlement.releasedEntries}</dd></div>
              </dl>
            ) : <p className="text-sm text-mist">{published ? "Not settled yet." : "Settlement runs automatically when the result is published."}</p>}
            {payout.allocations.length > 0 && (
              <ul className="mt-4 divide-y divide-line-soft text-sm">
                {payout.allocations.map((a) => (
                  <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <span>Winner {a.winnerNumber}, {a.tier} {a.userId && <Link href={`/admin/users/${a.userId}`} className="ml-2 font-mono text-[0.8125rem] text-accent">{a.userId.slice(-8)}</Link>}</span>
                    <span className="tabular-nums text-gold">{credits(a.amount)}, {a.status.replace("_", " ")}</span>
                  </li>
                ))}
              </ul>
            )}
            {published && <div className="mt-4"><SettleDrawButton drawId={draw.id} settled={payout.settlement?.status === "completed"} /></div>}
          </section>
        )}
        {canWrite && (
          <section className="casino-panel rounded-xl p-5">
            <h2 className="mb-3 text-lg font-bold">Draw log</h2>
            {!logs.length && <p className="text-sm text-mist">No recorded events.</p>}
            <ol className="divide-y divide-line">
              {logs.map(event => (
                <li key={event.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                  <div className="min-w-0">
                    <p>{event.action}</p>
                    <p className="mt-1 break-all text-[0.8125rem] text-mist">{event.actorId ? `Staff, ${event.actorId}` : "Scheduler"}</p>
                    {event.reason && <p className="mt-1 break-words text-[0.8125rem] text-mist">{event.reason}</p>}
                  </div>
                  <time dateTime={event.at} className="text-[0.8125rem] text-mist">{formatDateTime(event.at)}</time>
                </li>
              ))}
            </ol>
          </section>
        )}
      </div>
    </DashboardShell>
  );
}
