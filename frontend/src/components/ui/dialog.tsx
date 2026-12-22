"use client";

import { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";
import { Button } from "./button";

export function Dialog({
  title,
  children,
  onClose,
  drawer = false,
}: {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
  drawer?: boolean;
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
      onCancel={onClose}
      className={`max-h-dvh w-[min(100%,32rem)] border border-line bg-surface p-6 text-paper shadow-2xl backdrop:bg-black/65 backdrop:backdrop-blur-sm ${drawer ? "ml-auto h-dvh" : "m-auto rounded-2xl"}`}
    >
      <header className="mb-6 flex items-center justify-between gap-3">
        <h2 id={id} className="text-xl font-semibold">
          {title}
        </h2>
        <button
          aria-label="Close"
          onClick={onClose}
          className="rounded-lg p-2 hover:bg-white/10"
        >
          <X size={18} />
        </button>
      </header>
      {children}
    </dialog>
  );
}

export function ConfirmDialog({
  title,
  children,
  onClose,
  onConfirm,
  busy,
}: {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
  onConfirm: () => void;
  busy: boolean;
}) {
  return (
    <Dialog title={title} onClose={onClose}>
      {children}
      <div className="mt-6 flex justify-end gap-3">
        <Button disabled={busy} variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button disabled={busy} onClick={onConfirm}>
          {busy ? "Saving…" : "Confirm"}
        </Button>
      </div>
    </Dialog>
  );
}
