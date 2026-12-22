"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Pencil, Plus } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/button";
import { Field, TextInput, SelectInput, TextArea } from "@/components/ui/field";
import { Dialog, ConfirmDialog } from "@/components/ui/dialog";
import { apiRequest } from "@/services/api";
import type { Entry } from "@/services/content";

const placements = {
  announcement: [],
  faq: [],
  banner: ["home"],
  template: ["system", "security", "table", "draw"],
  page: ["about", "how-it-works", "responsible-participation", "terms", "privacy"],
};
const blank: Entry = {
  kind: "announcement",
  key: "",
  title: "",
  body: "",
  published: false,
};

export function ContentEditor({
  entries,
  total,
  page,
}: {
  entries: Entry[];
  total: number;
  page: number;
}) {
  const router = useRouter();
  const [draft, edit] = useState<Entry | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const compact = draft?.kind === "template" || draft?.kind === "banner";
  const keys = draft && placements[draft.kind];
  const close = () => {
    if (!busy) {
      edit(null);
      setError("");
      setConfirm(false);
    }
  };
  async function save(data: Entry) {
    setBusy(true);
    setError("");
    const { kind, key, title, body, published } = data;
    try {
      await apiRequest("/content/manage", {
        method: "PUT",
        body: JSON.stringify({ kind, key, title, body, published }),
      });
      edit(null);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save this entry.");
    } finally {
      setBusy(false);
      setConfirm(false);
    }
  }
  return (
    <>
      <div className="mb-5 flex flex-wrap gap-3">
        <Button onClick={() => edit(blank)} variant="violet">
          <Plus size={16} /> New entry
        </Button>
        <ButtonLink href="/admin/tables" variant="outline">
          Manage featured tables
        </ButtonLink>
      </div>
      <div className="divide-y divide-line rounded-2xl border bg-surface">
        {!entries.length && (
          <p className="p-6 text-mist">
            Create an entry to customize your site. Drafts stay private.
          </p>
        )}
        {entries.map((item) => (
          <button
            key={item.kind + item.key}
            className="flex w-full items-center gap-4 p-5 text-left hover:bg-white/5"
            onClick={() => edit(item)}
          >
            <span className="min-w-0 flex-1">
              <span className="block truncate text-xs text-mist">
                {item.kind} / {item.key}
              </span>
              <span className="block truncate font-medium">{item.title}</span>
            </span>
            <span className={item.published ? "text-accent" : "text-mist"}>
              {item.published ? "Published" : "Draft"}
            </span>
            <Pencil size={16} />
          </button>
        ))}
      </div>
      <div className="mt-5 flex gap-3">
        {page > 1 && (
          <ButtonLink variant="secondary" href={`/admin/content?page=${page - 1}`}>
            Previous
          </ButtonLink>
        )}
        {total > page * 20 && (
          <ButtonLink variant="secondary" href={`/admin/content?page=${page + 1}`}>
            Next
          </ButtonLink>
        )}
      </div>
      {draft && keys && (
        <Dialog
          title={draft.updatedAt ? "Edit content" : "New entry"}
          drawer
          onClose={close}
        >
          <form
            className="space-y-5"
            onSubmit={(e) => {
              e.preventDefault();
              setConfirm(true);
            }}
          >
            <Field label="Type" htmlFor="kind">
              <SelectInput
                id="kind"
                disabled={!!draft.updatedAt}
                value={draft.kind}
                onChange={(e) => {
                  const kind = e.target.value as Entry["kind"];
                  edit({ ...blank, kind, key: placements[kind][0] ?? "" });
                }}
              >
                {Object.keys(placements).map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </SelectInput>
            </Field>
            <Field
              label="Placement key"
              htmlFor="key"
              hint="Saving replaces the current entry at this key."
            >
              {keys.length ? (
                <SelectInput
                  id="key"
                  disabled={!!draft.updatedAt}
                  value={draft.key}
                  onChange={(e) => edit({ ...draft, key: e.target.value })}
                >
                  {keys.map((k) => (
                    <option key={k}>{k}</option>
                  ))}
                </SelectInput>
              ) : (
                <TextInput
                  id="key"
                  pattern="[a-z0-9\-]+"
                  placeholder="winter-update"
                  required
                  disabled={!!draft.updatedAt}
                  maxLength={64}
                  value={draft.key}
                  onChange={(e) => edit({ ...draft, key: e.target.value })}
                />
              )}
            </Field>
            <Field label="Title" htmlFor="title">
              <TextInput
                id="title"
                required
                maxLength={compact ? 60 : 120}
                value={draft.title}
                onChange={(e) => edit({ ...draft, title: e.target.value })}
              />
            </Field>
            <Field
              label="Body"
              htmlFor="body"
              hint={
                draft.kind === "template"
                  ? "Use {{title}} and {{body}} for the original event text."
                  : "Plain text only."
              }
            >
              <TextArea
                id="body"
                required
                rows={7}
                maxLength={compact ? 200 : 5000}
                value={draft.body}
                onChange={(e) => edit({ ...draft, body: e.target.value })}
              />
            </Field>
            <label className="flex items-center gap-3">
              <input
                className="size-5 accent-violet-500"
                type="checkbox"
                checked={draft.published}
                onChange={(e) => edit({ ...draft, published: e.target.checked })}
              />
              Published
            </label>
            {error && (
              <p role="alert" className="text-rose">
                {error}
              </p>
            )}
            <Button variant="violet" type="submit">
              Review changes
            </Button>
          </form>
          {confirm && (
            <ConfirmDialog
              title={draft.published ? "Publish changes?" : "Save as private draft?"}
              onClose={() => setConfirm(false)}
              onConfirm={() => void save(draft)}
              busy={busy}
            >
              <p className="text-sm text-mist">
                Replace {draft.kind} / {draft.key}
              </p>
              <h3 className="mt-4 font-semibold">{draft.title}</h3>
              <p className="mt-2 whitespace-pre-line text-mist">{draft.body}</p>
            </ConfirmDialog>
          )}
        </Dialog>
      )}
    </>
  );
}
