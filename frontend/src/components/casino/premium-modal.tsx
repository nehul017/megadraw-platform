"use client";

import { Check, X } from "lucide-react";
import { usePathname } from "next/navigation";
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
  const pathname = usePathname();
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, [pathname]);
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      className={cn(
        "m-auto max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] rise overflow-hidden rounded-xl border border-gold/50 bg-surface p-0 text-paper shadow-[0_40px_120px_rgb(0_0_0/70%)] backdrop:bg-black/80 backdrop:backdrop-blur-sm",
        size === "lg" ? "max-w-3xl" : "max-w-xl",
      )}
    >
      <div className="flex max-h-[calc(100dvh-1.5rem)] flex-col">
        <header className="room-felt border-b border-gold/40 px-5 pt-4 pb-4 sm:px-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              {eyebrow && <p className="font-semibold text-gold-bright">{eyebrow}</p>}
              <h2 id={id} className="mt-0.5 type-table-title">{title}</h2>
            </div>
            <button aria-label="Close" onClick={onClose} className="-mt-1 -mr-2 grid size-11 shrink-0 place-items-center rounded-lg text-paper/80 hover:bg-black/30 hover:text-paper">
              <X className="size-5" />
            </button>
          </div>
          {steps && step !== undefined && (
            <ol className="mt-4 flex items-center gap-1.5" aria-label="Progress">
              {steps.map((label, i) => (
                <li key={label} className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className={cn("h-1.5 rounded-full transition-colors duration-500", i <= step ? "bg-gold-bright" : "bg-black/45")} />
                  <span className={cn("hidden truncate text-xs font-bold sm:block", i === step ? "text-paper" : "text-paper/65")}
                    aria-current={i === step ? "step" : undefined}>
                    {label}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
        {footer && <footer className="flex flex-wrap justify-end gap-2 border-t border-line-soft bg-black/30 px-5 py-4 max-sm:[&>button]:flex-1 sm:px-6">{footer}</footer>}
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
      <div className="space-y-3 leading-relaxed text-mist">{children}</div>
      {acknowledgement && (
        <label className="mt-4 flex items-start gap-3 rounded-lg border bg-ink-2/60 p-3.5">
          <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-gold" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} />
          <span>{acknowledgement}</span>
        </label>
      )}
    </PremiumModal>
  );
}
