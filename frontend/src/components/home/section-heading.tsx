import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Reveal } from "@/components/ui/reveal";

export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p
      className={cn(
        "inline-flex items-center gap-2 rounded-full border border-gold/40 bg-gold/10 px-4 py-1.5 text-sm font-extrabold tracking-[0.08em] text-gold-bright uppercase",
        className,
      )}
    >
      <span aria-hidden className="size-2 rounded-full bg-gold-bright shadow-[0_0_10px_#f0d48f]" />
      {children}
    </p>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  action,
  align = "left",
}: {
  eyebrow: string;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  align?: "left" | "center";
}) {
  const center = align === "center";
  return (
    <Reveal
      className={cn(
        "flex gap-6",
        center ? "flex-col items-center text-center" : "flex-wrap items-end justify-between",
      )}
    >
      <div className={cn("max-w-3xl", center && "flex flex-col items-center")}>
        <Eyebrow>{eyebrow}</Eyebrow>
        <h2 className="type-section mt-5 text-balance text-paper">{title}</h2>
        {description ? <p className="mt-4 max-w-2xl text-lg leading-relaxed text-mist lg:text-xl">{description}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </Reveal>
  );
}
