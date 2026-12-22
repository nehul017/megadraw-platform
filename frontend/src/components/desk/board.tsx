import { ChevronRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** One ruled board of figures instead of a row of separate cards. */
export function FigureBoard({ items, className }: {
  items: { label: string; value: ReactNode; hint?: string; href?: string }[]; className?: string;
}) {
  return (
    <dl className={cn("gold-frame grid grid-cols-2 gap-px overflow-hidden rounded-xl bg-line-soft", items.length === 3 ? "sm:grid-cols-3" : "lg:grid-cols-4", className)}>
      {items.map(({ label, value, hint, href }) => (
        <div key={label} className="relative flex flex-col bg-surface p-4 transition has-[a:hover]:bg-surface-2 sm:p-5">
          <dt className="text-[0.9375rem] font-semibold text-mist">
            {href ? <Link href={href} className="after:absolute after:inset-0 hover:text-paper">{label}</Link> : label}
          </dt>
          <dd className="mt-2 text-[1.75rem] leading-none font-extrabold text-gold-bright tabular-nums sm:text-[2.1rem]">{value}</dd>
          {hint && <dd className="mt-2 text-sm text-mist">{hint}</dd>}
        </div>
      ))}
    </dl>
  );
}

export function DeskPanel({ title, href, linkLabel, children, className }: {
  title: string; href?: string; linkLabel?: string; children: ReactNode; className?: string;
}) {
  return (
    <section className={cn("casino-panel min-w-0 rounded-xl p-5", className)}>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <h2 className="text-lg font-bold">{title}</h2>
        {href && <Link href={href} className="inline-flex min-h-9 items-center gap-1 text-[0.9375rem] font-bold text-accent hover:underline">{linkLabel}<ChevronRight className="size-4" aria-hidden /></Link>}
      </div>
      <div className="mt-3">{children}</div>
    </section>
  );
}
