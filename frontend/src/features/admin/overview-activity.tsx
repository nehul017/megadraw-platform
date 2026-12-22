import Link from "next/link";
import { DeskPanel } from "@/components/desk/board";
import { formatDateTime } from "@/lib/format";
import type { AdminDashboardData } from "@/types/admin";

function uptimeLabel(seconds: number) {
  const days = Math.floor(seconds / 86_400);
  const hours = Math.floor((seconds % 86_400) / 3_600);
  const minutes = Math.floor((seconds % 3_600) / 60);
  if (days > 0) return `${days}d ${hours}h ${minutes}m`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

function scheduleParts(iso: string) {
  const date = new Date(iso);
  return {
    date: new Intl.DateTimeFormat("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    }).format(date),
    time:
      new Intl.DateTimeFormat("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
        timeZone: "UTC",
      }).format(date) + " UTC",
  };
}

export function SystemHealth({ health }: { health: AdminDashboardData["health"] }) {
  const rows = [
    {
      label: "API uptime",
      value: uptimeLabel(health.uptimeSeconds),
      dot: "bg-[#4bcf96]",
    },
    {
      label: "MongoDB",
      value: health.databaseConnected ? "Connected" : "Offline",
      dot: health.databaseConnected ? "bg-[#4bcf96]" : "bg-rose",
    },
    {
      label: "Maintenance mode",
      value: health.maintenanceMode ? "On" : "Off",
      dot: health.maintenanceMode ? "bg-gold" : "bg-[#4bcf96]",
    },
  ];

  return (
    <DeskPanel title="System health">
      <ul className="divide-y divide-line-soft">
        {rows.map((row) => (
          <li key={row.label} className="flex items-center justify-between gap-3 py-2.5">
            <span className="flex items-center gap-2 text-mist">
              <span className={`size-2 shrink-0 rounded-full ${row.dot}`} aria-hidden />
              {row.label}
            </span>
            <span className="font-medium text-paper">{row.value}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[0.8125rem] text-mist">
        Last health check {formatDateTime(health.checkedAt)}
      </p>
    </DeskPanel>
  );
}

export function UpcomingDraws({ draws }: { draws: AdminDashboardData["upcomingDraws"] }) {
  return (
    <DeskPanel title="Next draws" href="/admin/draws" linkLabel="All draws">
      {draws.length === 0 ? <p className="text-mist">No scheduled draws.</p> : (
        <ol className="grid gap-2">
          {draws.map((draw) => {
            const when = scheduleParts(draw.scheduledAt);
            return (
              <li key={draw.id} className="ticket relative grid grid-cols-[6.5rem_minmax(0,1fr)] items-center rounded-lg transition hover:brightness-125">
                <time dateTime={draw.scheduledAt} className="px-3 py-3">
                  <span className="block text-lg leading-tight font-extrabold text-gold-bright">{when.time.replace(" UTC", "")}</span>
                  <span className="text-[0.8125rem] text-mist">{when.date}</span>
                </time>
                <Link href={`/admin/draws/${draw.id}`} className="truncate px-4 font-semibold after:absolute after:inset-0">{draw.identifier}</Link>
              </li>
            );
          })}
        </ol>
      )}
      <p className="mt-3 text-sm text-mist">Times are in UTC.</p>
    </DeskPanel>
  );
}
