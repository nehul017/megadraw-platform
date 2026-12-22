import { cn } from "@/lib/cn";

const tones = {
  emerald: "bg-accent/15 text-accent border-accent/30",
  violet: "bg-accent-2/15 text-[#c4b1ff] border-accent-2/30",
  gold: "bg-gold/15 text-gold border-gold/30",
  slate: "bg-white/5 text-mist border-white/10",
  rose: "bg-[#f87171]/10 text-[#fca5a5] border-[#f87171]/25",
  sky: "bg-[#38bdf8]/10 text-[#7dd3fc] border-[#38bdf8]/25",
} as const;

export type BadgeTone = keyof typeof tones;

export function Badge({
  children,
  tone = "slate",
  className,
  pulse = false,
}: {
  children: React.ReactNode;
  tone?: BadgeTone;
  className?: string;
  pulse?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-[0.06em]",
        tones[tone],
        className,
      )}
    >
      {pulse ? <span className="pulse-dot" /> : null}
      {children}
    </span>
  );
}
