import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("room-felt relative overflow-hidden rounded-xl border border-gold/25 px-6 py-12 text-center", className)}>
      <div aria-hidden className="sunburst absolute inset-0" />
      <div className="relative flex flex-col items-center">
        {Icon ? <Icon className="mb-4 size-9 text-gold-bright" strokeWidth={1.5} aria-hidden /> : null}
        <h3 className="type-table-title text-paper">{title}</h3>
        {description ? <p className="mt-2 max-w-md text-base text-paper/80">{description}</p> : null}
        {action ? <div className="mt-6">{action}</div> : null}
      </div>
    </div>
  );
}
