import { Badge, type BadgeTone } from "@/components/ui/badge";
import { statuses, type TicketStatus } from "@/services/support";

const tones: Record<TicketStatus, BadgeTone> = {
  open: "gold", in_progress: "violet", answered: "sky", resolved: "emerald", closed: "slate",
};
const dateTime = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium", timeStyle: "short", timeZone: "UTC",
});

export function TicketTime({ date }: { date: string }) {
  return <time dateTime={date} className="text-sm text-mist">{dateTime.format(new Date(date))} UTC</time>;
}

export function TicketBadge({ status }: { status: TicketStatus }) {
  return <Badge tone={tones[status]}>{statuses[status]}</Badge>;
}
