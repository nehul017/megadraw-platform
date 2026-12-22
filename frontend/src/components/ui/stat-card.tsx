import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

const tones = {
  emerald: {
    icon: "bg-accent/15 text-accent",
    border: "hover:border-accent/30",
    ring: "ring-emerald",
  },
  violet: {
    icon: "bg-accent-2/15 text-accent-2",
    border: "hover:border-accent-2/30",
    ring: "ring-violet",
  },
  gold: {
    icon: "bg-gold/15 text-gold",
    border: "hover:border-gold/30",
    ring: "ring-gold",
  },
  slate: {
    icon: "bg-white/5 text-mist",
    border: "hover:border-white/15",
    ring: "",
  },
} as const;

export type StatTone = keyof typeof tones;

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "emerald",
  className,
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon?: LucideIcon;
  tone?: StatTone;
  className?: string;
}) {
  const t = tones[tone];

  return (
    <div
      className={cn(
        "card-elevated group relative h-full overflow-hidden rounded-2xl border border-white/8 p-4 transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_16px_40px_rgba(0,0,0,0.28)] sm:p-5",
        t.border,
        className,
      )}
    >
      <div className="flex h-full items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-mist">
            {label}
          </p>
          <p className="font-display mt-2 text-3xl tracking-tight text-paper">
            {value}
          </p>
          {hint ? <p className="mt-1.5 text-xs leading-relaxed text-mist">{hint}</p> : null}
        </div>
        {Icon ? (
          <div
            className={cn(
              "flex size-11 shrink-0 items-center justify-center rounded-xl transition group-hover:scale-105",
              t.icon,
            )}
          >
            <Icon className="size-5" />
          </div>
        ) : null}
      </div>
    </div>
  );
}
