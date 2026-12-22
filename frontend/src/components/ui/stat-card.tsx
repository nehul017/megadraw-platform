import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

const tones = {
  emerald: "text-accent",
  violet: "text-[#b79cff]",
  gold: "text-gold-bright",
  slate: "text-mist",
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
  return (
    <div className={cn("casino-panel h-full rounded-xl p-4", className)}>
      <p className="flex items-center gap-2 text-sm font-semibold text-mist">
        {Icon ? <Icon className={cn("size-4 shrink-0", tones[tone])} aria-hidden /> : null}
        {label}
      </p>
      <p className="mt-2.5 type-stat wrap-anywhere text-paper">{value}</p>
      {hint ? <p className="mt-1.5 text-[0.8125rem] leading-snug text-mist">{hint}</p> : null}
    </div>
  );
}
