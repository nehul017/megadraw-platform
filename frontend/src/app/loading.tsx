import { DigitalChip } from "@/components/casino/digital-chip";

export default function Loading() {
  return (
    <div role="status" className="grid min-h-[60vh] place-items-center">
      <DigitalChip size={64} className="animate-spin [animation-duration:1.6s]" />
      <span className="sr-only">Loading…</span>
    </div>
  );
}
