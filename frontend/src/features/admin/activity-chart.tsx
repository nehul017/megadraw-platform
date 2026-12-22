"use client";

import { Activity } from "lucide-react";
import { useState } from "react";
import { formatNumber } from "@/lib/format";
import type { AdminDashboardData } from "@/types/admin";

type Day = AdminDashboardData["dailyActivity"][number];

const series = [
  { key: "registrations", name: "Registrations", color: "#8B5CF6" },
  { key: "joins", name: "Table joins", color: "#18D69A" },
  { key: "published", name: "Published draws", color: "#F5C76A" },
] as const;

function dayNumber(iso: string) {
  return String(Number(iso.slice(8, 10)));
}

function rangeLabel(days: Day[]) {
  if (!days.length) return "Last 14 days · UTC";
  const format = (iso: string) =>
    new Intl.DateTimeFormat("en-GB", {
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    }).format(new Date(`${iso}T00:00:00Z`));
  return `${format(days[0].date)} – ${format(days[days.length - 1].date)} · UTC`;
}

export function ActivityChart({ days }: { days: Day[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const totals = {
    registrations: days.reduce((sum, day) => sum + day.registrations, 0),
    joins: days.reduce((sum, day) => sum + day.joins, 0),
    published: days.reduce((sum, day) => sum + day.published, 0),
  };
  const empty = totals.registrations + totals.joins + totals.published === 0;
  const max = Math.max(
    1,
    ...days.flatMap((day) => [day.registrations, day.joins, day.published]),
  );
  const active = hover === null ? null : days[hover];
  const mid = Math.round(max / 2);

  return (
    <section className="card-elevated overflow-hidden rounded-2xl p-4 sm:p-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 font-display text-base font-semibold text-paper">
            <Activity className="size-4 text-accent-2" aria-hidden />
            Recent activity
          </h2>
          <p className="mt-1 text-xs text-mist">
            Registrations, table joins and published draws · {rangeLabel(days)}
          </p>
        </div>
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-mist">
          {series.map((item) => (
            <li key={item.key} className="flex items-center gap-1.5">
              <span
                className="size-2 rounded-full"
                style={{ background: item.color }}
                aria-hidden
              />
              {item.name}
              <strong className="font-medium text-paper">
                {formatNumber(totals[item.key])}
              </strong>
            </li>
          ))}
        </ul>
      </header>

      {empty ? (
        <p className="mt-4 rounded-xl border border-dashed border-line px-4 py-12 text-center text-sm text-mist">
          No registrations, table joins, or published draws in this period.
        </p>
      ) : (
        <div className="relative mt-4">
          <div className="flex gap-2">
            <div className="flex h-44 w-7 shrink-0 flex-col justify-between text-right text-[11px] text-mist sm:h-52">
              <span>{formatNumber(max)}</span>
              {max > 1 ? <span>{formatNumber(mid)}</span> : <span />}
              <span>0</span>
            </div>
            <div
              className="grid min-w-0 flex-1"
              style={{ gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` }}
              role="img"
              aria-label={`Activity from ${rangeLabel(days)}`}
            >
              {days.map((day, index) => (
                <button
                  key={day.date}
                  type="button"
                  className={`relative h-44 cursor-crosshair rounded-md sm:h-52 ${
                    hover === index ? "bg-[#172235]" : ""
                  }`}
                  aria-label={`${day.date}: ${day.registrations} registrations, ${day.joins} table joins, ${day.published} published draws`}
                  onMouseEnter={() => setHover(index)}
                  onMouseLeave={() => setHover(null)}
                  onFocus={() => setHover(index)}
                  onBlur={() => setHover(null)}
                >
                  <span className="absolute inset-0 flex items-stretch justify-center gap-px">
                    {series.map((item) => {
                      const value = day[item.key];
                      const share = value === 0 ? 0 : Math.max(3, (value / max) * 100);
                      return (
                        <span
                          key={item.key}
                          className="grid h-full w-1 sm:w-1.5 md:w-2"
                          style={{ gridTemplateRows: `${100 - share}% ${share}%` }}
                        >
                          <span />
                          <span
                            className="rounded-sm"
                            style={{ background: value === 0 ? "transparent" : item.color }}
                          />
                        </span>
                      );
                    })}
                  </span>
                </button>
              ))}
            </div>
          </div>
          <div
            className="mt-1.5 grid pl-9 text-[10px] text-mist sm:text-[11px]"
            style={{ gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` }}
          >
            {days.map((day, index) => (
              <span
                key={day.date}
                className={`text-center ${hover === index ? "font-medium text-paper" : ""}`}
              >
                {dayNumber(day.date)}
              </span>
            ))}
          </div>
          {active && hover !== null && (
            <div
              className="pointer-events-none absolute z-10 w-44 -translate-x-1/2 rounded-xl border border-white/10 bg-[#080B12] px-3 py-2 text-xs shadow-xl"
              style={{
                left: `${Math.min(78, Math.max(28, 8 + ((hover + 0.5) / days.length) * 84))}%`,
                top: 0,
              }}
            >
              <p className="font-medium text-paper">{active.date}</p>
              {series.map((item) => (
                <p key={item.key} className="mt-1 flex items-center justify-between gap-3 text-mist">
                  <span className="flex items-center gap-1.5">
                    <span
                      className="size-1.5 rounded-full"
                      style={{ background: item.color }}
                    />
                    {item.name}
                  </span>
                  <span className="font-medium text-paper">{formatNumber(active[item.key])}</span>
                </p>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
