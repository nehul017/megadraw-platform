import type { ReactNode } from "react";

export function SectionHeader({
  title,
  description,
  action,
  id,
}: {
  title: ReactNode;
  description?: string;
  action?: ReactNode;
  id?: string;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
      <div className="min-w-0">
        <h2 id={id} className="type-section text-paper">{title}</h2>
        {description ? <p className="mt-1 max-w-2xl text-base text-mist">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}
