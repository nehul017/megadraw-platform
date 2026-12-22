import { Dice6, History, Lock, Table2 } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CasinoTable3D } from "@/components/casino/casino-table-3d";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { SeatMeter } from "@/components/casino/seat-meter";
import { RoomImage } from "@/components/casino/table-poster";
import { TableTabs } from "@/components/desk/table-tabs";
import { roomOf } from "@/lib/rooms";
import { adminSidebarFor } from "@/features/admin/admin-sidebar";
import { StatusBadge } from "@/components/tables/status-badge";
import { requireAdminUser } from "@/features/admin/admin-gate";
import { DrawActions } from "@/features/admin/draw-actions";
import { TableActions } from "@/features/admin/table-actions";
import { formatDateTime } from "@/lib/format";
import { getAdminTable } from "@/services/admin";
import { ApiError } from "@/services/api-error";
import { getTableVersions } from "@/services/finance";
import { credits } from "@/types/finance";

export const metadata = { title: "Table" };
export const dynamic = "force-dynamic";

export default async function AdminTableDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireAdminUser(`/admin/tables/${id}`);
  const canWrite = ["admin", "super_admin"].includes(user.role);
  if (!/^[a-f0-9]{24}$/i.test(id)) notFound();

  let payload;
  try {
    payload = await getAdminTable(id);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }

  const { table, draws, participantCount } = payload;
  const versions = await getTableVersions(id).catch(() => []);
  const economy = table.economy?.enabled ? table.economy : null;

  return (
    <DashboardShell
      title={table.name}
      description={table.summary}
      badge="Table"
      icon={Table2}
      items={adminSidebarFor(user.role)}
      variant="admin"
      action={
        <>
          {!["draft", "cancelled"].includes(table.status) && (
            <ButtonLink href={`/tables/${table.slug}`} variant="secondary" size="sm">View public page</ButtonLink>
          )}
        </>
      }
    >
      <TableTabs id={id} participants={canWrite ? participantCount : undefined} bids={economy?.bidding.enabled} />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-5">
          <section data-room={roomOf(table)} className="room-frame rounded-xl border border-(--room)/45">
            <div aria-hidden className="absolute inset-0"><RoomImage table={table} sizes="(min-width: 1280px) 50vw, 100vw" eager className="object-[50%_60%]" /></div>
            <div aria-hidden className="absolute inset-0 bg-[linear-gradient(180deg,transparent,var(--room-deep)_82%)]" />
            <div className="relative flex min-h-80 flex-col justify-end p-5">
              <div><StatusBadge status={table.status} /></div>
              <SeatMeter className="mt-4" taken={participantCount} capacity={table.maxParticipants} />
              <dl className="mt-4 grid grid-cols-2 gap-4 border-t border-white/15 pt-4 sm:grid-cols-4">
                {[
                  ["Entry fee", economy ? credits(economy.joiningFee) : "Free"],
                  ["Winners", table.winnerCount],
                  ["Minimum players", table.minParticipants ?? "None"],
                  ["Draw", formatDateTime(table.drawScheduledAt)],
                ].map(([label, value]) => <div key={label}><dt className="text-sm text-paper/70">{label}</dt><dd className="mt-0.5 font-bold">{value}</dd></div>)}
              </dl>
              {table.cancellationReason && <p className="mt-3 rounded-lg bg-black/60 p-3 text-rose">Cancelled: {table.cancellationReason}</p>}
            </div>
          </section>

          {economy && (
            <section className="casino-panel rounded-xl p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-bold">Economy</h2>
                {table.financialLockedAt || !["draft", "upcoming"].includes(table.status) || table.currentParticipants > 0
                  ? <Badge tone="gold"><Lock className="size-3" />Financially locked</Badge>
                  : <Badge tone="slate">Editable</Badge>}
              </div>
              <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-4">
                <div><dt className="text-mist">Joining fee</dt><dd className="font-semibold">{credits(economy.joiningFee)}</dd></div>
                <div><dt className="text-mist">Bidding</dt><dd className="font-semibold">{economy.bidding.enabled ? `${credits(economy.bidding.minBid)}–${credits(economy.bidding.maxBid)}` : "Off"}</dd></div>
                <div><dt className="text-mist">{economy.payout.deductionLabel}</dt><dd className="font-semibold">{economy.payout.deductionPercent}%</dd></div>
                <div><dt className="text-mist">Config version</dt><dd className="font-semibold">v{table.configVersion ?? 1}</dd></div>
              </dl>
              <ul className="mt-4 flex flex-wrap gap-2 text-[0.8125rem]">
                {economy.payout.tiers.map((t) => (
                  <li key={t.fromRank} className="rounded-full border border-gold/30 px-3 py-1 text-gold">
                    {t.label || (t.fromRank === t.toRank ? `Winner ${t.fromRank}` : `Winners ${t.fromRank}–${t.toRank}`)}, {t.percent}%
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="casino-panel rounded-xl p-5">
            <div className="flex items-center gap-2">
              <Dice6 className="h-4 w-4 text-accent-2" />
              <h2 className="text-lg font-bold">Draws</h2>
            </div>
            <ul className="mt-4 divide-y divide-line-soft">
              {draws.length === 0 ? (
                <li className="py-4 text-sm text-mist">No draws for this table.</li>
              ) : (
                draws.map((draw) => (
                  <li key={draw.id} className="space-y-3 py-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Link href={`/admin/draws/${draw.id}`} className="font-mono text-sm wrap-anywhere text-accent hover:underline">
                          {draw.identifier}
                        </Link>
                        <Badge tone={draw.status === "published" ? "emerald" : draw.status === "scheduled" ? "gold" : draw.status === "processing" ? "violet" : "slate"}>
                          {draw.status}
                        </Badge>
                      </div>
                      <p className="text-[0.8125rem] text-mist">{draw.winnerCount} winners, scheduled {formatDateTime(draw.scheduledAt)}</p>
                    </div>
                    <div className="grid gap-2 text-[0.8125rem] text-mist sm:grid-cols-2">
                      <div>
                        <p className="text-[0.8125rem]">Commitment</p>
                        <p className="font-mono break-all text-paper/80">{draw.seedCommitment || "—"}</p>
                      </div>
                      <div>
                        <p className="text-[0.8125rem]">Reveal</p>
                        <p className="font-mono break-all text-paper/80">{draw.seedReveal || "sealed"}</p>
                      </div>
                    </div>
                    <DrawActions drawId={draw.id} status={draw.status} />
                  </li>
                ))
              )}
            </ul>
          </section>
        </div>

        <aside className="space-y-5">
          <section className="casino-panel rounded-xl p-5">
            <CasinoTable3D flat compact shape={table.shape ?? "oval"} theme={table.theme ?? "emerald"} capacity={table.maxParticipants}
              participants={[]} info={{ name: table.name, status: table.status, participantCount: table.currentParticipants, capacity: table.maxParticipants }} />
            <h3 className="mt-3 font-semibold text-paper">Table settings</h3>
            <dl className="mt-3 space-y-2 text-[0.8125rem] text-mist">
              <div><dt>Slug</dt><dd className="wrap-anywhere text-paper">{table.slug}</dd></div>
              <div><dt>Shape, theme, category</dt><dd className="text-paper capitalize">{table.shape ?? "oval"}, {table.theme ?? "emerald"}, {(table.category ?? "classic").replace("_", " ")}</dd></div>
              <div><dt>Visibility</dt><dd className="text-paper capitalize">{table.visibility ?? "public"} {table.featured && "and featured"}</dd></div>
              <div><dt>Participation</dt><dd className="text-paper">{economy ? "Demo credits" : "Free"}</dd></div>
              <div><dt>Registration</dt><dd className="text-paper">{table.registrationOpen ? "Open" : table.status === "upcoming" ? "Upcoming" : "Closed"}</dd></div>
              <div><dt>Opens</dt><dd className="text-paper">{table.registrationOpensAt ? formatDateTime(table.registrationOpensAt) : "On publication"}</dd></div>
              <div><dt>Closes</dt><dd className="text-paper">{formatDateTime(table.registrationClosesAt ?? table.drawScheduledAt)}</dd></div>
              {table.isSample ? <div><dt>Flag</dt><dd><Badge tone="gold">Sample</Badge></dd></div> : null}
            </dl>
          </section>

          <section className="casino-panel rounded-xl p-5">
            <h3 className="flex items-center gap-2 text-lg font-bold"><History className="size-4 text-mist" />Configuration history</h3>
            <p className="mt-1 text-[0.8125rem] text-mist">Append-only. Every saved change is a new version.</p>
            <ol className="mt-3 max-h-80 space-y-2 overflow-y-auto">
              {versions.length === 0 && <li className="text-sm text-mist">No recorded versions.</li>}
              {versions.map((v) => (
                <li key={v.version} className="rounded-lg border border-line-soft p-2.5 text-[0.8125rem]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-paper">v{v.version}</span>
                    <span className="text-mist">{formatDateTime(v.createdAt)}</span>
                  </div>
                  <p className="mt-1 text-mist">{v.changedFields.length ? v.changedFields.join(", ") : "Created"}</p>
                  {v.financialLocked && <p className="mt-1 text-gold">Recorded while financially locked</p>}
                </li>
              ))}
            </ol>
          </section>
        </aside>
      </div>

      {canWrite && <div className="mt-5"><TableActions table={table} /></div>}
    </DashboardShell>
  );
}
