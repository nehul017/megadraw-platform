"use client";

import { Check, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";

export function PremiumModal({
  title,
  eyebrow,
  steps,
  step,
  onClose,
  children,
  footer,
  size = "md",
}: {
  title: string;
  eyebrow?: string;
  steps?: string[];
  step?: number;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  size?: "md" | "lg";
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      className={cn(
        "m-auto max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] overflow-hidden rounded-3xl border border-gold/30 bg-surface p-0 text-paper shadow-[0_40px_120px_rgba(0,0,0,.7)] backdrop:bg-black/75 backdrop:backdrop-blur-sm",
        size === "lg" ? "max-w-3xl" : "max-w-xl",
      )}
    >
      <div className="flex max-h-[calc(100dvh-1.5rem)] flex-col">
        <header className="relative border-b border-line-soft bg-[radial-gradient(ellipse_at_top,rgb(8_124_84/35%),transparent_70%)] px-6 pt-5 pb-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              {eyebrow && <p className="type-label text-gold">{eyebrow}</p>}
              <h2 id={id} className="mt-1 text-2xl font-semibold">{title}</h2>
            </div>
            <button aria-label="Close" onClick={onClose} className="rounded-lg p-2 text-mist hover:bg-white/10 hover:text-paper">
              <X className="size-4" />
            </button>
          </div>
          {steps && step !== undefined && (
            <ol className="mt-4 flex items-center gap-1.5" aria-label="Progress">
              {steps.map((label, i) => (
                <li key={label} className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className={cn("h-1 rounded-full", i < step ? "bg-accent" : i === step ? "bg-gold" : "bg-white/10")} />
                  <span className={cn("hidden truncate text-xs font-bold sm:block", i === step ? "text-paper" : "text-mist")}
                    aria-current={i === step ? "step" : undefined}>
                    {label}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">{children}</div>
        {footer && <footer className="flex flex-wrap justify-end gap-2 border-t border-line-soft bg-ink-2/50 px-6 py-4">{footer}</footer>}
      </div>
    </dialog>
  );
}

export function ConfirmationDialog({
  title,
  children,
  confirmLabel = "Confirm",
  tone = "primary",
  acknowledgement,
  busy,
  onClose,
  onConfirm,
}: {
  title: string;
  children: ReactNode;
  confirmLabel?: string;
  tone?: "primary" | "danger" | "gold";
  /** When set, the user must tick this statement before confirming. */
  acknowledgement?: string;
  busy: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const [accepted, setAccepted] = useState(!acknowledgement);
  return (
    <PremiumModal
      title={title}
      onClose={onClose}
      footer={
        <>
          <Button variant="outline" disabled={busy} onClick={onClose}>Cancel</Button>
          <Button variant={tone} disabled={busy || !accepted} onClick={onConfirm}>
            {busy ? "Working…" : <><Check className="size-4" />{confirmLabel}</>}
          </Button>
        </>
      }
    >
      <div className="space-y-3 text-sm leading-relaxed text-mist">{children}</div>
      {acknowledgement && (
        <label className="mt-4 flex items-start gap-2.5 rounded-xl border border-line-soft bg-ink-2/60 p-3 text-sm">
          <input type="checkbox" className="mt-0.5 size-4 accent-[#18d69a]" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} />
          <span>{acknowledgement}</span>
        </label>
      )}
    </PremiumModal>
  );
}
