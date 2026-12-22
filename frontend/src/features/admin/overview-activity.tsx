import { CalendarClock, Server } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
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
      dot: "bg-accent",
    },
    {
      label: "MongoDB",
      value: health.databaseConnected ? "Connected" : "Offline",
      dot: health.databaseConnected ? "bg-accent" : "bg-rose",
    },
    {
      label: "Maintenance mode",
      value: health.maintenanceMode ? "On" : "Off",
      dot: health.maintenanceMode ? "bg-gold" : "bg-accent",
    },
  ];

  return (
    <section className="rounded-2xl border border-white/8 bg-[#111A2A] p-4 sm:p-5">
      <h2 className="flex items-center gap-2 font-display text-base font-semibold text-paper">
        <Server className="size-4 text-accent" aria-hidden />
        System health
      </h2>
      <ul className="mt-3 divide-y divide-white/8">
        {rows.map((row) => (
          <li key={row.label} className="flex items-center justify-between gap-3 py-2.5 text-sm">
            <span className="flex items-center gap-2 text-mist">
              <span className={`size-2 shrink-0 rounded-full ${row.dot}`} aria-hidden />
              {row.label}
            </span>
            <span className="font-medium text-paper">{row.value}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-mist">
        Last health check {formatDateTime(health.checkedAt)}
      </p>
    </section>
  );
}

export function UpcomingDraws({
  draws,
}: {
  draws: AdminDashboardData["upcomingDraws"];
}) {
  return (
    <section className="card-elevated rounded-2xl p-4 sm:p-5">
      <h2 className="flex items-center gap-2 font-display text-base font-semibold text-paper">
        <CalendarClock className="size-4 text-gold" aria-hidden />
        Upcoming draws
      </h2>
      {draws.length === 0 ? (
        <p className="mt-3 text-sm text-mist">No scheduled draws.</p>
      ) : (
        <ul className="mt-2 divide-y divide-white/8">
          {draws.map((draw) => {
            const when = scheduleParts(draw.scheduledAt);
            return (
              <li key={draw.id} className="py-2.5">
                <div className="flex items-start justify-between gap-3">
                  <p className="min-w-0 truncate text-sm font-medium text-paper">{draw.identifier}</p>
                  <Badge tone="gold">Scheduled</Badge>
                </div>
                <div className="mt-1 flex items-center justify-between gap-3">
                  <time dateTime={draw.scheduledAt} className="text-xs text-mist">
                    {when.date} · {when.time}
                  </time>
                  <Link
                    href={`/admin/draws/${draw.id}`}
                    className="shrink-0 text-xs font-medium text-accent hover:underline"
                  >
                    View details
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
