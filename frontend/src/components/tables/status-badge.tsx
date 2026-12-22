import { Badge, type BadgeTone } from "@/components/ui/badge";
import type { TableStatus } from "@/types/table";

const labels: Record<TableStatus, string> = {
  draft: "Draft",
  upcoming: "Opening soon",
  open: "Open to join",
  almost_full: "Almost full",
  full: "Full",
  closed: "Joining closed",
  drawing: "Drawing now",
  completed: "Finished",
  cancelled: "Cancelled",
};

const tones: Record<TableStatus, BadgeTone> = {
  draft: "slate",
  upcoming: "gold",
  open: "emerald",
  almost_full: "gold",
  full: "violet",
  closed: "slate",
  drawing: "violet",
  completed: "slate",
  cancelled: "rose",
};

const pulsing: Record<TableStatus, boolean> = {
  draft: false,
  upcoming: false,
  open: true,
  almost_full: true,
  full: false,
  closed: false,
  drawing: true,
  completed: false,
  cancelled: false,
};

export function StatusBadge({ status }: { status: TableStatus }) {
  return (
    <Badge tone={tones[status]} pulse={pulsing[status]}>
      {labels[status]}
    </Badge>
  );
}
