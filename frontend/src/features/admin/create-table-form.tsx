"use client";

import { useRouter } from "next/navigation";
import Image from "next/image";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, SelectInput, TextArea, TextInput } from "@/components/ui/field";
import { FormStatus } from "@/features/auth/form-status";
import { ApiError } from "@/services/api-error";
import { createAdminTable, updateAdminTable } from "@/services/admin";
import type { PublicTable } from "@/types/table";

type TableInput = Parameters<typeof createAdminTable>[0];

function time(value: FormDataEntryValue | null, original?: string | null) {
  if (!value) return null;
  if (value === original?.slice(0, 16)) return original;
  return new Date(`${value}Z`).toISOString();
}

export function CreateTableForm({ table }: { table?: PublicTable }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [preview, setPreview] = useState<TableInput>();
  const [saved, setSaved] = useState(false);
  const draft = !table || table.status === "draft";

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSaved(false);
    const form = new FormData(event.currentTarget);
    const intent = (event.nativeEvent as SubmitEvent).submitter?.getAttribute("value");
    try {
      const draw = time(form.get("drawScheduledAt"), table?.drawScheduledAt);
      const opens = time(form.get("registrationOpensAt"), table?.registrationOpensAt);
      const closes = time(form.get("registrationClosesAt"), table?.registrationClosesAt);
      if (!draw || Date.parse(draw) <= Date.now()) return setError("Choose a future draw time.");
      if ((opens && opens >= (closes ?? draw)) || (closes && closes > draw)) {
        return setError("Registration must open before closing and close by the draw time.");
      }
      const input: TableInput = {
        name: String(form.get("name") ?? ""),
        summary: String(form.get("summary") ?? ""),
        description: String(form.get("description") ?? ""),
        rules: String(form.get("rules") ?? ""),
        bannerAccent: form.get("bannerAccent") as TableInput["bannerAccent"],
        maxParticipants: Number(form.get("maxParticipants") ?? 100),
        winnerCount: Number(form.get("winnerCount") ?? 10),
        drawScheduledAt: draw, registrationOpensAt: opens, registrationClosesAt: closes,
        featured: form.has("featured"),
        visibility: form.get("visibility") as TableInput["visibility"],
        status: draft ? intent === "publish" ? "open" : "draft" : undefined,
      };
      if (input.winnerCount >= input.maxParticipants) return setError("Winners must be fewer than seats.");
      if (intent === "preview") return setPreview(input);
      setPending(true);
      const result = table ? await updateAdminTable(table.id, input) : await createAdminTable(input);
      setSaved(true);
      setPreview(undefined);
      if (!table) router.push(`/admin/tables/${result.id}`);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Unable to save the table.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} onChange={() => { setPreview(undefined); setSaved(false); }}
      className="space-y-5 rounded-xl border border-line bg-surface p-5">
      <h2 className="text-lg font-semibold">{table ? "Edit table" : "Table details"}</h2>
      <div className="grid gap-5 md:grid-cols-2">
        <Field label="Name" htmlFor="name">
          <TextInput id="name" name="name" required minLength={2} maxLength={80} defaultValue={table?.name} />
        </Field>
        <Field label="Banner accent" htmlFor="bannerAccent">
          <SelectInput id="bannerAccent" name="bannerAccent" defaultValue={table?.bannerAccent ?? "emerald"}>
            <option value="emerald">Emerald</option>
            <option value="violet">Violet</option>
            <option value="gold">Gold</option>
            <option value="slate">Slate</option>
          </SelectInput>
        </Field>
      </div>

      <Field label="One-line summary" htmlFor="summary" hint="Shown on cards and headers">
        <TextInput id="summary" name="summary" required minLength={8} maxLength={240} defaultValue={table?.summary} />
      </Field>

      <Field label="Description" htmlFor="description" hint="Optional long form details">
        <TextArea id="description" name="description" maxLength={2000} rows={4} defaultValue={table?.description} />
      </Field>

      <Field label="Table rules" htmlFor="rules" hint="Additional information for members. Locked while seats are held. Platform eligibility always applies.">
        <TextArea id="rules" name="rules" maxLength={1200} rows={3} readOnly={!!table?.currentParticipants} defaultValue={table?.rules} />
      </Field>

      <div className="grid gap-5 md:grid-cols-2">
        <Field label="Max participants" htmlFor="maxParticipants">
          <TextInput
            id="maxParticipants"
            name="maxParticipants"
            type="number"
            min={Math.max(2, table?.currentParticipants ?? 0)}
            max={10000}
            defaultValue={table?.maxParticipants ?? 100}
            required
          />
        </Field>
        <Field label="Winner count" htmlFor="winnerCount" hint="Must be less than max">
          <TextInput
            id="winnerCount"
            name="winnerCount"
            type="number"
            min={1}
            defaultValue={table?.winnerCount ?? 10}
            required
          />
        </Field>
        <Field label="Registration opens (UTC)" htmlFor="registrationOpensAt" hint="Leave blank to open on publication.">
          <TextInput id="registrationOpensAt" name="registrationOpensAt" type="datetime-local"
            readOnly={!!table?.currentParticipants} defaultValue={table?.registrationOpensAt?.slice(0, 16)} />
        </Field>
        <Field label="Registration closes (UTC)" htmlFor="registrationClosesAt" hint="Defaults to the draw time.">
          <TextInput id="registrationClosesAt" name="registrationClosesAt" type="datetime-local"
            defaultValue={table?.registrationClosesAt?.slice(0, 16)} />
        </Field>
        <Field label="Draw time (UTC)" htmlFor="drawScheduledAt">
          <TextInput id="drawScheduledAt" name="drawScheduledAt" type="datetime-local"
            defaultValue={table?.drawScheduledAt.slice(0, 16)} required />
        </Field>
        <Field label="Visibility" htmlFor="visibility">
          <SelectInput id="visibility" name="visibility" defaultValue={table?.visibility ?? "public"}>
            <option value="public">Public · listed</option>
            <option value="unlisted">Unlisted · link only</option>
          </SelectInput>
        </Field>
      </div>

      <label className="flex items-center gap-3 text-sm">
        <input type="checkbox" name="featured" defaultChecked={table?.featured} className="size-4 accent-accent" />
        Feature this table when publicly listed
      </label>
      {preview && (
        <section aria-label="Table preview" className="overflow-hidden rounded-xl border border-line bg-ink-2" aria-live="polite">
          <Image unoptimized src={`/art/${preview.bannerAccent}.svg`} width={600} height={240} alt=""
            className="aspect-[3/1] w-full object-cover" />
          <div className="space-y-2 p-5">
            <p className="eyebrow">Preview · Free demo</p>
            <h3 className="text-xl font-semibold wrap-anywhere">{preview.name}</h3>
            <p className="text-sm text-mist">{preview.summary}</p>
            <p className="text-sm whitespace-pre-line text-mist">{preview.description}</p>
            {preview.rules && <p className="text-sm whitespace-pre-line text-mist">Rules: {preview.rules}</p>}
            <p className="text-sm">{preview.maxParticipants} seats · {preview.winnerCount} winners</p>
            <p className="text-xs text-mist">Draw: {preview.drawScheduledAt.slice(0, 16).replace("T", " ")} UTC</p>
          </div>
        </section>
      )}

      {error ? <FormStatus tone="error" message={error} /> : null}
      {saved && <FormStatus tone="success" message="Table saved." />}

      <div className="flex flex-wrap justify-end gap-3">
        <Button type="submit" variant="outline" value="preview" disabled={pending}>Preview</Button>
        {draft && <Button type="submit" variant="secondary" value="draft" disabled={pending}>Save draft</Button>}
        <Button type="submit" value="publish" disabled={pending}>
          {pending ? "Saving…" : draft ? "Publish table" : "Save changes"}
        </Button>
      </div>
    </form>
  );
}
