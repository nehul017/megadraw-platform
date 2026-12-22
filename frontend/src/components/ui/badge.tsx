import { cn } from "@/lib/cn";

const tones = {
  emerald: "bg-[#0d3524] text-[#8df0c2] border-[#4bcf96]/35",
  violet: "bg-[#261947] text-[#d3c2ff] border-[#8a63f2]/45",
  gold: "bg-[#33260d] text-gold-bright border-gold/40",
  slate: "bg-black/45 text-mist border-white/12",
  rose: "bg-[#3a151b] text-[#ffc2bc] border-rose/40",
  sky: "bg-[#10294a] text-[#b5d6ff] border-sky/40",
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
        "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[0.8125rem] leading-none font-bold whitespace-nowrap",
        tones[tone],
        className,
      )}
    >
      {pulse ? <span className="pulse-dot" /> : null}
      {typeof children === "string" ? children.charAt(0).toUpperCase() + children.slice(1) : children}
    </span>
  );
}
