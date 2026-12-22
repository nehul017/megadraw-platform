"use client";

import { AlertTriangle, Check, Lock, Monitor, Plus, Smartphone, Trash2 } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useMemo, useState, type ReactNode } from "react";
import { CasinoTable3D } from "@/components/casino/casino-table-3d";
import { ConfirmationDialog } from "@/components/casino/premium-modal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, SelectInput, TextArea, TextInput } from "@/components/ui/field";
import { FormStatus } from "@/features/auth/form-status";
import { cn } from "@/lib/cn";
import { roomArt } from "@/lib/rooms";
import { estimatedPool, payoutIssues, previewAllocation, toMinor } from "@/lib/payout";
import { createAdminTable, updateAdminTable, type EconomyInput } from "@/services/admin";
import { ApiError } from "@/services/api-error";
import { credits, type PayoutTier, type TableCategory, type TableShape, type TableTheme } from "@/types/finance";
import type { PublicTable } from "@/types/table";

type Input = Parameters<typeof createAdminTable>[0];

interface State {
  name: string; summary: string; description: string; rules: string; eligibility: string;
  category: TableCategory; shape: TableShape; theme: TableTheme; imageUrl: string;
  bannerAccent: NonNullable<Input["bannerAccent"]>; visibility: NonNullable<Input["visibility"]>; featured: boolean;
  maxParticipants: number; minParticipants: string; winnerCount: number;
  registrationOpensAt: string; registrationClosesAt: string; drawScheduledAt: string;
  joiningFee: string;
  biddingEnabled: boolean; minBid: string; maxBid: string; defaultBid: string; increment: string; maxBidsPerUser: number; bidDeadline: string;
  deductionPercent: number; deductionLabel: string; tiers: PayoutTier[];
}

const rooms: Record<TableTheme, string> = { emerald: "Emerald", crimson: "Crimson", gold: "Gold", midnight: "Midnight", royal: "Royal purple" };

const steps = ["Name and look", "Seats and entry", "Bids", "Winners", "Prize shares"];

const local = (iso?: string | null) => (iso ? iso.slice(0, 16) : "");
const toIso = (value: string, original?: string | null) => (!value ? null : value === original?.slice(0, 16) ? original : new Date(`${value}Z`).toISOString());

function initial(table?: PublicTable): State {
  const e = table?.economy;
  const inThreeDays = new Date(Date.now() + 3 * 86_400_000);
  inThreeDays.setUTCMinutes(0, 0, 0);
  return {
    name: table?.name ?? "", summary: table?.summary ?? "", description: table?.description ?? "", rules: table?.rules ?? "",
    eligibility: table?.eligibility ?? "", category: table?.category ?? "classic", shape: table?.shape ?? "oval",
    theme: table?.theme ?? "emerald", imageUrl: table?.imageUrl ?? "", bannerAccent: table?.bannerAccent ?? "emerald",
    visibility: table?.visibility ?? "public", featured: table?.featured ?? false,
    maxParticipants: table?.maxParticipants ?? 12, minParticipants: table?.minParticipants ? String(table.minParticipants) : "",
    winnerCount: table?.winnerCount ?? 3,
    registrationOpensAt: local(table?.registrationOpensAt), registrationClosesAt: local(table?.registrationClosesAt),
    drawScheduledAt: local(table?.drawScheduledAt ?? inThreeDays.toISOString()),
    joiningFee: e?.joiningFee ?? (table ? "0.00" : "10.00"),
    biddingEnabled: e?.bidding.enabled ?? false, minBid: e?.bidding.enabled ? e.bidding.minBid : "5.00",
    maxBid: e?.bidding.enabled ? e.bidding.maxBid : "100.00", defaultBid: e?.bidding.enabled ? e.bidding.defaultBid : "10.00",
    increment: e?.bidding.enabled ? e.bidding.increment : "5.00", maxBidsPerUser: e?.bidding.maxBidsPerUser ?? 3,
    bidDeadline: local(e?.bidding.deadline),
    deductionPercent: e?.payout.deductionPercent ?? 10, deductionLabel: e?.payout.deductionLabel ?? "Platform deduction",
    tiers: e?.payout.tiers?.length ? e.payout.tiers : [
      { fromRank: 1, toRank: 1, percent: 50, label: "Grand" },
      { fromRank: 2, toRank: 2, percent: 30, label: "Second" },
      { fromRank: 3, toRank: 3, percent: 20, label: "Third" },
    ],
  };
}

function Section({ letter, title, description, children, locked }: {
  letter: string; title: string; description: string; children: ReactNode; locked?: boolean;
}) {
  return (
    <section id={`step-${letter}`} className="casino-panel scroll-mt-36 rounded-xl p-5 sm:p-6" aria-labelledby={`section-${letter}`}>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span aria-hidden className="brass grid size-9 shrink-0 place-items-center rounded-full font-extrabold">{letter}</span>
          <div>
            <h2 id={`section-${letter}`} className="text-xl font-bold">{title}</h2>
            <p className="text-sm text-mist">{description}</p>
          </div>
        </div>
        {locked && <Badge tone="gold"><Lock className="size-3" />Locked</Badge>}
      </div>
      <fieldset disabled={locked} className="space-y-5 disabled:opacity-70">{children}</fieldset>
    </section>
  );
}

export function TableBuilder({ table }: { table?: PublicTable }) {
  const router = useRouter();
  const [s, setS] = useState<State>(() => initial(table));
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [examplePool, setExamplePool] = useState("");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const [pending, setPending] = useState(false);
  const [confirmPublish, setConfirmPublish] = useState(false);
  const [openedAt] = useState(() => Date.now());
  const set = <K extends keyof State>(key: K, value: State[K]) => { setSaved(""); setS((prev) => ({ ...prev, [key]: value })); };

  const draft = !table || table.status === "draft";
  // Mirrors the server: financial rules freeze once registration starts or anyone joins.
  const locked = Boolean(table && (table.financialLockedAt || !["draft", "upcoming"].includes(table.status) || table.currentParticipants > 0));
  const scheduleLocked = Boolean(table?.currentParticipants);

  const tierIssues = useMemo(() => payoutIssues(s.tiers, s.winnerCount), [s.tiers, s.winnerCount]);
  const tierTotal = s.tiers.reduce((sum, t) => sum + Math.round(t.percent * 100), 0) / 100;

  const issues: string[] = [];
  if (s.name.trim().length < 2) issues.push("Add a table name");
  if (s.summary.trim().length < 8) issues.push("Add a summary of at least 8 characters");
  if (s.winnerCount >= s.maxParticipants) issues.push("Winners must be fewer than seats");
  if (s.minParticipants && (Number(s.minParticipants) < 2 || Number(s.minParticipants) > s.maxParticipants)) issues.push("Minimum players must be between 2 and the capacity");
  if (toMinor(s.joiningFee) === null) issues.push("Joining fee needs at most two decimals");
  if (s.biddingEnabled) {
    const [min, max, def, inc] = [s.minBid, s.maxBid, s.defaultBid, s.increment].map(toMinor);
    if ([min, max, def, inc].some((v) => v === null)) issues.push("Bid amounts need at most two decimals");
    else if (!(min! > BigInt(0) && min! <= def! && def! <= max!)) issues.push("Bids need 0 < minimum ≤ default ≤ maximum");
    else if (inc! <= BigInt(0) || (def! - min!) % inc! !== BigInt(0) || (max! - min!) % inc! !== BigInt(0)) issues.push("Default and maximum bids must be reachable from the minimum in whole increments");
  }
  const drawIso = toIso(s.drawScheduledAt, table?.drawScheduledAt);
  const opensIso = toIso(s.registrationOpensAt, table?.registrationOpensAt);
  const closesIso = toIso(s.registrationClosesAt, table?.registrationClosesAt);
  if (!drawIso || (!table && Date.parse(drawIso) <= openedAt)) issues.push("Choose a future draw time");
  if (drawIso && ((opensIso && opensIso >= (closesIso ?? drawIso)) || (closesIso && closesIso > drawIso))) issues.push("Registration must open before it closes, and close by the draw time");
  const deadlineIso = toIso(s.bidDeadline, table?.economy?.bidding.deadline);
  if (s.biddingEnabled && deadlineIso && drawIso && deadlineIso > (closesIso ?? drawIso)) issues.push("Bidding must close by the time registration closes");
  if (!locked) issues.push(...tierIssues);

  const scenarios = [
    { label: "Half full", pool: estimatedPool(s.joiningFee, Math.ceil(s.maxParticipants / 2)) },
    { label: "Full table", pool: estimatedPool(s.joiningFee, s.maxParticipants) },
    ...(s.biddingEnabled ? [{ label: "Full + default bids", pool: estimatedPool(s.joiningFee, s.maxParticipants, s.defaultBid, s.maxParticipants) }] : []),
  ];
  const customPool = examplePool && toMinor(examplePool) !== null ? examplePool : scenarios[scenarios.length - 1].pool;
  const example = previewAllocation(customPool, s.deductionPercent, s.tiers, s.winnerCount);

  function economy(): EconomyInput {
    return {
      joiningFee: s.joiningFee,
      bidding: s.biddingEnabled
        ? { enabled: true, minBid: s.minBid, maxBid: s.maxBid, defaultBid: s.defaultBid, increment: s.increment, maxBidsPerUser: s.maxBidsPerUser, deadline: deadlineIso }
        : { enabled: false },
      payout: { deductionPercent: s.deductionPercent, deductionLabel: s.deductionLabel, tiers: s.tiers },
    };
  }

  async function save(intent: "draft" | "publish" | "update") {
    setError("");
    setSaved("");
    if (issues.length) return setError(issues[0]);
    setPending(true);
    try {
      const input: Input = {
        name: s.name, summary: s.summary, description: s.description, rules: s.rules, eligibility: s.eligibility,
        category: s.category, shape: s.shape, theme: s.theme, imageUrl: s.imageUrl, bannerAccent: s.bannerAccent,
        visibility: s.visibility, featured: s.featured, maxParticipants: s.maxParticipants,
        minParticipants: s.minParticipants ? Number(s.minParticipants) : null,
        winnerCount: s.winnerCount, drawScheduledAt: drawIso!, registrationOpensAt: opensIso, registrationClosesAt: closesIso,
        ...(intent !== "update" ? { status: intent === "publish" ? "open" as const : "draft" as const } : {}),
        ...(locked ? {} : { economy: economy() }),
      };
      if (locked) delete (input as Partial<Input>).winnerCount;
      const result = table ? await updateAdminTable(table.id, input) : await createAdminTable(input);
      setSaved(intent === "publish" ? "Table published. The draw is scheduled and the seed is sealed." : "Table saved.");
      setConfirmPublish(false);
      if (!table) router.push(`/admin/tables/${result.id}`);
      router.refresh();
    } catch (caught) {
      setConfirmPublish(false);
      setError(caught instanceof ApiError ? caught.message : "Unable to save the table.");
    } finally {
      setPending(false);
    }
  }

  function updateTier(index: number, patch: Partial<PayoutTier>) {
    set("tiers", s.tiers.map((t, i) => (i === index ? { ...t, ...patch } : t)));
  }
  function splitEvenly() {
    const each = Math.floor(10000 / s.winnerCount) / 100;
    const tiers: PayoutTier[] = [{ fromRank: 1, toRank: 1, percent: Number((100 - each * (s.winnerCount - 1)).toFixed(2)), label: "Winner 1" }];
    if (s.winnerCount > 1) tiers.push({ fromRank: 2, toRank: s.winnerCount, percent: Number((each * (s.winnerCount - 1)).toFixed(2)), label: "Other winners" });
    set("tiers", tiers);
  }

  const previewTable = (
    <CasinoTable3D
      key={device}
      shape={s.shape}
      theme={s.theme}
      capacity={s.maxParticipants}
      participants={[]}
      compact={device === "mobile"}
      flat={device === "mobile"}
      info={{
        name: s.name || "Untitled table", status: draft ? "open" : table!.status, participantCount: 0, capacity: s.maxParticipants,
        closesAt: closesIso ?? drawIso, drawAt: drawIso, estimatedPool: scenarios[1]?.pool ?? null,
      }}
    />
  );

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 xl:grid-cols-[minmax(0,1fr)_23rem] 2xl:grid-cols-[minmax(0,1fr)_30rem]">
      <div className="space-y-4">
        <nav aria-label="Builder steps" className="no-scrollbar sticky top-16 z-20 -mx-1 flex gap-1 overflow-x-auto bg-ink px-1 py-2 max-lg:top-28">
          {steps.map((step, i) => (
            <a key={step} href={`#step-${i + 1}`} className="flex min-h-10 shrink-0 items-center gap-2 rounded-lg border border-line px-3 text-[0.9375rem] font-semibold text-mist hover:border-gold/60 hover:text-paper">
              <span aria-hidden className="text-gold">{i + 1}</span>{step}
            </a>
          ))}
        </nav>
        <Section letter="1" title="Name and look" description="How the table appears on the casino floor.">
          <div className="grid gap-5 md:grid-cols-2">
            <Field label="Table name" htmlFor="name"><TextInput id="name" value={s.name} maxLength={80} onChange={(e) => set("name", e.target.value)} /></Field>
            <Field label="Category" htmlFor="category">
              <SelectInput id="category" value={s.category} onChange={(e) => set("category", e.target.value as TableCategory)}>
                <option value="classic">Classic</option><option value="high_roller">High roller</option><option value="vip">VIP</option>
                <option value="community">Community</option><option value="special">Special event</option>
              </SelectInput>
            </Field>
          </div>
          <Field label="One-line summary" htmlFor="summary" hint="Shown on cards and headers">
            <TextInput id="summary" value={s.summary} maxLength={240} onChange={(e) => set("summary", e.target.value)} />
          </Field>
          <Field label="Description" htmlFor="description"><TextArea id="description" rows={3} maxLength={2000} value={s.description} onChange={(e) => set("description", e.target.value)} /></Field>
          <fieldset>
            <legend className="mb-2 font-semibold">Room</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {(Object.keys(rooms) as TableTheme[]).map((theme) => (
                <label key={theme} data-room={theme} className="group relative block h-28 cursor-pointer overflow-hidden rounded-lg border-2 border-line transition hover:border-(--room) has-checked:border-gold-bright has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-gold-bright">
                  <input type="radio" name="theme" value={theme} checked={s.theme === theme} onChange={() => set("theme", theme)} className="sr-only" />
                  <Image src={roomArt[theme]} alt="" fill sizes="12rem" className="object-cover transition-transform duration-500 group-hover:scale-106" />
                  <span className="absolute inset-0 bg-[linear-gradient(180deg,transparent_35%,rgb(0_0_0/85%))]" />
                  <span className="absolute inset-x-2.5 bottom-2 flex items-center justify-between text-[0.9375rem] font-bold">{rooms[theme]}{s.theme === theme && <Check className="size-5 text-gold-bright" aria-hidden />}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="grid gap-5 md:grid-cols-2">
            <Field label="Table shape" htmlFor="shape">
              <SelectInput id="shape" value={s.shape} onChange={(e) => set("shape", e.target.value as TableShape)}>
                <option value="circle">Circle</option><option value="oval">Oval</option><option value="poker">Poker</option>
                <option value="vip">VIP</option><option value="themed">Themed</option>
              </SelectInput>
            </Field>
            <Field label="Visibility" htmlFor="visibility">
              <SelectInput id="visibility" value={s.visibility} onChange={(e) => set("visibility", e.target.value as State["visibility"])}>
                <option value="public">Public, listed</option><option value="unlisted">Unlisted, link only</option>
              </SelectInput>
            </Field>
          </div>
          <Field label="Image URL" htmlFor="imageUrl" hint="Optional HTTPS image for promotional use">
            <TextInput id="imageUrl" type="url" placeholder="https://" value={s.imageUrl} onChange={(e) => set("imageUrl", e.target.value)} />
          </Field>
          <Field label="Table rules" htmlFor="rules" hint={scheduleLocked ? "Locked while seats are held." : "Shown before members confirm."}>
            <TextArea id="rules" rows={3} maxLength={1200} readOnly={scheduleLocked} value={s.rules} onChange={(e) => set("rules", e.target.value)} />
          </Field>
          <Field label="Eligibility" htmlFor="eligibility" hint="Platform age, verification and jurisdiction checks always apply.">
            <TextArea id="eligibility" rows={2} maxLength={600} value={s.eligibility} onChange={(e) => set("eligibility", e.target.value)} />
          </Field>
          <label className="flex items-center gap-3 text-sm">
            <input type="checkbox" checked={s.featured} onChange={(e) => set("featured", e.target.checked)} className="size-5 accent-accent" />
            Feature this table when publicly listed
          </label>
        </Section>

        <Section letter="2" title="Seats, times and entry" description="How many can play, when, and what a seat costs in demo credits.">
          <div className="grid gap-5 md:grid-cols-3">
            <Field label="Maximum players" htmlFor="maxParticipants">
              <TextInput id="maxParticipants" type="number" min={Math.max(2, table?.currentParticipants ?? 0)} max={10000}
                value={s.maxParticipants} onChange={(e) => set("maxParticipants", Number(e.target.value))} />
            </Field>
            <Field label="Minimum players" htmlFor="minParticipants" hint="Below this the draw is cancelled and refunded">
              <TextInput id="minParticipants" type="number" min={2} placeholder="No minimum" disabled={locked}
                value={s.minParticipants} onChange={(e) => set("minParticipants", e.target.value)} />
            </Field>
            <Field label="Joining fee (demo credits)" htmlFor="joiningFee" hint={locked ? "Locked once registration starts" : "0 for a free table"}>
              <TextInput id="joiningFee" inputMode="decimal" disabled={locked} value={s.joiningFee} onChange={(e) => set("joiningFee", e.target.value)} />
            </Field>
            <Field label="Registration opens (UTC)" htmlFor="opens" hint="Blank opens on publication">
              <TextInput id="opens" type="datetime-local" readOnly={scheduleLocked} value={s.registrationOpensAt} onChange={(e) => set("registrationOpensAt", e.target.value)} />
            </Field>
            <Field label="Registration closes (UTC)" htmlFor="closes" hint="Defaults to the draw time">
              <TextInput id="closes" type="datetime-local" value={s.registrationClosesAt} onChange={(e) => set("registrationClosesAt", e.target.value)} />
            </Field>
            <Field label="Draw time (UTC)" htmlFor="drawAt">
              <TextInput id="drawAt" type="datetime-local" value={s.drawScheduledAt} onChange={(e) => set("drawScheduledAt", e.target.value)} />
            </Field>
          </div>
        </Section>

        <Section letter="3" title="Bidding" description="Optional bids add demo credits to the pool. They never change winning odds." locked={locked}>
          <label className="flex items-center gap-3 text-sm">
            <input type="checkbox" checked={s.biddingEnabled} onChange={(e) => set("biddingEnabled", e.target.checked)} className="size-5 accent-accent" />
            Enable bidding for this table
          </label>
          {s.biddingEnabled && (
            <div className="grid gap-5 md:grid-cols-3">
              <Field label="Minimum bid" htmlFor="minBid"><TextInput id="minBid" inputMode="decimal" value={s.minBid} onChange={(e) => set("minBid", e.target.value)} /></Field>
              <Field label="Default bid" htmlFor="defaultBid"><TextInput id="defaultBid" inputMode="decimal" value={s.defaultBid} onChange={(e) => set("defaultBid", e.target.value)} /></Field>
              <Field label="Maximum bid" htmlFor="maxBid"><TextInput id="maxBid" inputMode="decimal" value={s.maxBid} onChange={(e) => set("maxBid", e.target.value)} /></Field>
              <Field label="Increment" htmlFor="increment"><TextInput id="increment" inputMode="decimal" value={s.increment} onChange={(e) => set("increment", e.target.value)} /></Field>
              <Field label="Bids per player" htmlFor="maxBidsPerUser">
                <TextInput id="maxBidsPerUser" type="number" min={1} max={50} value={s.maxBidsPerUser} onChange={(e) => set("maxBidsPerUser", Number(e.target.value))} />
              </Field>
              <Field label="Bidding closes (UTC)" htmlFor="bidDeadline" hint="Blank uses registration close">
                <TextInput id="bidDeadline" type="datetime-local" value={s.bidDeadline} onChange={(e) => set("bidDeadline", e.target.value)} />
              </Field>
            </div>
          )}
        </Section>

        <Section letter="4" title="Winners" description="How many players win and how they are chosen." locked={locked}>
          <div className="grid gap-5 md:grid-cols-3">
            <Field label="Number of winners" htmlFor="winnerCount" hint="Fewer than the number of seats">
              <TextInput id="winnerCount" type="number" min={1} value={s.winnerCount} onChange={(e) => set("winnerCount", Number(e.target.value))} />
            </Field>
            <Field label="Selection method" htmlFor="selection" hint="Fixed: server-side CSPRNG with commit-reveal">
              <TextInput id="selection" readOnly value="Uniform random (verifiable)" />
            </Field>
            <Field label="Tie policy" htmlFor="tie" hint="Each entry can win at most one position">
              <TextInput id="tie" readOnly value="Unique positions" />
            </Field>
          </div>
          <p className="text-[0.8125rem] text-mist">Results are published only after server verification. Published results and payout rules cannot be edited afterwards.</p>
        </Section>

        <Section letter="5" title="Prize shares" description="How the pot is split after the deduction. Shares must total exactly 100%." locked={locked}>
          <div className="grid gap-5 md:grid-cols-2">
            <Field label="Platform deduction (%)" htmlFor="deduction" hint="0–30%, at most two decimals">
              <TextInput id="deduction" type="number" step="0.01" min={0} max={30} value={s.deductionPercent} onChange={(e) => set("deductionPercent", Number(e.target.value))} />
            </Field>
            <Field label="Deduction label" htmlFor="deductionLabel">
              <TextInput id="deductionLabel" maxLength={60} value={s.deductionLabel} onChange={(e) => set("deductionLabel", e.target.value)} />
            </Field>
          </div>
          <div className="space-y-2">
            <div className="hidden grid-cols-[1fr_1fr_1fr_1.4fr_auto] gap-2 px-1 text-[0.8125rem] text-mist sm:grid">
              <span>From winner</span><span>To winner</span><span>Percent</span><span>Label</span><span className="w-9" />
            </div>
            {s.tiers.map((tier, i) => (
              <div key={i} className="grid grid-cols-2 gap-2 rounded-xl border border-line-soft p-2 sm:grid-cols-[1fr_1fr_1fr_1.4fr_auto] sm:border-0 sm:p-0">
                <TextInput aria-label={`Tier ${i + 1} from`} type="number" min={1} value={tier.fromRank} onChange={(e) => updateTier(i, { fromRank: Number(e.target.value) })} />
                <TextInput aria-label={`Tier ${i + 1} to`} type="number" min={1} value={tier.toRank} onChange={(e) => updateTier(i, { toRank: Number(e.target.value) })} />
                <TextInput aria-label={`Tier ${i + 1} percent`} type="number" step="0.01" min={0} value={tier.percent} onChange={(e) => updateTier(i, { percent: Number(e.target.value) })} />
                <TextInput aria-label={`Tier ${i + 1} label`} maxLength={40} value={tier.label ?? ""} onChange={(e) => updateTier(i, { label: e.target.value })} />
                <button type="button" aria-label={`Remove tier ${i + 1}`} disabled={s.tiers.length === 1}
                  onClick={() => set("tiers", s.tiers.filter((_, j) => j !== i))}
                  className="grid size-11 place-items-center rounded-xl border border-line text-mist hover:text-rose disabled:opacity-30">
                  <Trash2 className="size-4" />
                </button>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" size="sm" variant="secondary" onClick={() => {
              const last = s.tiers.reduce((m, t) => Math.max(m, t.toRank), 0);
              set("tiers", [...s.tiers, { fromRank: last + 1, toRank: last + 1, percent: 0, label: "" }]);
            }}><Plus className="size-4" />Add tier</Button>
            <Button type="button" size="sm" variant="outline" onClick={splitEvenly}>Split evenly</Button>
            <span className={cn("ml-auto text-sm font-semibold tabular-nums", tierTotal === 100 ? "text-accent" : "text-rose")}>Total {tierTotal.toFixed(2)}%</span>
          </div>
          {!locked && tierIssues.length > 0 && (
            <ul className="space-y-1 rounded-xl border border-rose/30 bg-rose/8 p-3 text-sm text-rose">
              {tierIssues.map((issue) => <li key={issue} className="flex gap-2"><AlertTriangle className="mt-0.5 size-3.5 shrink-0" />{issue}</li>)}
            </ul>
          )}

          <div className="rounded-xl border border-gold/25 bg-ink-2/60 p-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="font-bold text-gold-bright">Live payout examples</p>
                <p className="text-[0.8125rem] text-mist">Estimates for illustration. Final amounts are computed by the server at settlement.</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {scenarios.map((sc) => (
                  <button key={sc.label} type="button" onClick={() => setExamplePool(sc.pool)}
                    className={cn("rounded-full border px-3 py-1 text-[0.8125rem]", customPool === sc.pool ? "border-gold bg-gold/15 text-gold" : "border-line text-mist hover:text-paper")}>
                    {sc.label}, {credits(sc.pool)}
                  </button>
                ))}
                <TextInput aria-label="Custom example pool" inputMode="decimal" placeholder="Custom pool" className="h-8 w-32 text-[0.8125rem]"
                  value={examplePool} onChange={(e) => setExamplePool(e.target.value)} />
              </div>
            </div>
            {example ? (
              <div className="desk-table mt-4 overflow-x-auto rounded-lg">
                <table className="w-full min-w-[420px] text-sm">
                  <tbody className="divide-y divide-line-soft">
                    <tr><td className="py-1.5 text-mist">Gross pool</td><td className="py-1.5 text-right tabular-nums">{credits(example.pool)}</td></tr>
                    <tr><td className="py-1.5 text-mist">{s.deductionLabel || "Deduction"} ({s.deductionPercent}%)</td><td className="py-1.5 text-right text-rose tabular-nums">−{credits(example.deduction)}</td></tr>
                    <tr><td className="py-1.5 font-semibold">Distributable</td><td className="py-1.5 text-right font-semibold text-accent tabular-nums">{credits(example.distributable)}</td></tr>
                    {example.lines.slice(0, 10).map((line) => (
                      <tr key={line.winnerNumber}>
                        <td className="py-1.5 text-mist">Winner {line.winnerNumber}, {line.tierLabel} ({Number(line.percent.toFixed(4))}%)</td>
                        <td className="py-1.5 text-right text-gold tabular-nums">{credits(line.amount)}</td>
                      </tr>
                    ))}
                    {example.lines.length > 10 && <tr><td colSpan={2} className="py-1.5 text-[0.8125rem] text-mist">…and {example.lines.length - 10} more winners</td></tr>}
                    <tr><td className="py-1.5 text-mist">Rounding remainder (kept in reserve, reported)</td><td className="py-1.5 text-right tabular-nums">{credits(example.remainder)}</td></tr>
                  </tbody>
                </table>
              </div>
            ) : <p className="mt-3 text-sm text-mist">Fix the payout tiers to see examples.</p>}
          </div>
        </Section>

        {locked && (
          <p className="flex gap-2 rounded-xl border border-gold/50 bg-[#33260d] p-4 text-sm text-gold-bright">
            <Lock className="mt-0.5 size-4 shrink-0" />
            Financial rules are locked because registration has started. Fees, bidding, winners and payouts cannot change silently. Each saved edit is recorded as a new configuration version.
          </p>
        )}
        {error && <FormStatus tone="error" message={error} />}
        {saved && <FormStatus tone="success" message={saved} />}
        <div className="flex flex-wrap justify-end gap-3">
          {draft ? (
            <>
              <Button type="button" variant="secondary" disabled={pending} onClick={() => save("draft")}>{pending ? "Saving…" : "Save draft"}</Button>
              <Button type="button" variant="gold" disabled={pending} onClick={() => (issues.length ? setError(issues[0]) : setConfirmPublish(true))}>Publish table</Button>
            </>
          ) : (
            <Button type="button" disabled={pending} onClick={() => save("update")}>{pending ? "Saving…" : "Save changes"}</Button>
          )}
        </div>
      </div>

      <aside className="space-y-4 xl:sticky xl:top-20">
        <section className="casino-panel rounded-xl p-5" aria-labelledby="section-F">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <h2 id="section-F" className="text-lg font-bold">Live preview</h2>
            </div>
            <div className="flex rounded-xl border border-line p-0.5" role="group" aria-label="Preview device">
              {(["desktop", "mobile"] as const).map((d) => (
                <button key={d} type="button" aria-pressed={device === d} onClick={() => setDevice(d)}
                  className={cn("flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[0.8125rem]", device === d ? "bg-gold/15 text-gold" : "text-mist")}>
                  {d === "desktop" ? <Monitor className="size-3.5" /> : <Smartphone className="size-3.5" />}{d === "desktop" ? "Desktop" : "Mobile"}
                </button>
              ))}
            </div>
          </div>
          {device === "desktop" ? previewTable : (
            <div className="mx-auto w-[300px] rounded-[2.2rem] border-[6px] border-[#2b2438] bg-ink p-3 shadow-2xl">
              <div className="mx-auto mb-2 h-1.5 w-16 rounded-full bg-white/10" />
              <p className="truncate px-1 text-sm font-semibold">{s.name || "Untitled table"}</p>
              {previewTable}
              <div className="mt-3 rounded-xl brass py-2 text-center text-sm font-bold">Take a seat, {Number(s.joiningFee) ? credits(s.joiningFee) : "Free"}</div>
            </div>
          )}
          <dl className="mt-4 grid grid-cols-3 gap-2 text-center text-sm">
            <div className="rounded-xl bg-ink-2/70 p-2"><dt className="text-mist">Seats</dt><dd className="font-semibold">{s.maxParticipants}</dd></div>
            <div className="rounded-xl bg-ink-2/70 p-2"><dt className="text-mist">Winners</dt><dd className="font-semibold text-gold">{s.winnerCount}</dd></div>
            <div className="rounded-xl bg-ink-2/70 p-2"><dt className="text-mist">Entry</dt><dd className="font-semibold">{Number(s.joiningFee) ? credits(s.joiningFee) : "Free"}</dd></div>
          </dl>
        </section>
        {issues.length > 0 && (
          <section className="rounded-xl border border-line-soft bg-ink-2/60 p-4 text-sm">
            <p className="font-semibold">Before publishing</p>
            <ul className="mt-2 space-y-1 text-mist">{issues.map((i) => <li key={i}>• {i}</li>)}</ul>
          </section>
        )}
      </aside>

      {confirmPublish && (
        <ConfirmationDialog title="Publish this table?" confirmLabel="Publish" tone="gold" busy={pending}
          acknowledgement="I have checked the fee, bidding, winner and payout configuration."
          onClose={() => setConfirmPublish(false)} onConfirm={() => save("publish")}>
          <p>Publishing opens the table, schedules the draw and seals the draw seed commitment.</p>
          <p>Once anyone joins, the joining fee, bidding rules, winner count and payout distribution are locked. Changes are recorded as configuration versions and audited.</p>
          <p className="text-gold">Demo credits only. No real money or crypto is involved.</p>
        </ConfirmationDialog>
      )}
    </div>
  );
}
