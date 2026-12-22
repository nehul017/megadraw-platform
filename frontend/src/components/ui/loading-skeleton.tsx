import { cn } from "@/lib/cn";

export function LoadingSkeleton({
  variant = "lines",
  count = 3,
  className,
  label = "Loading",
}: {
  variant?: "lines" | "cards" | "table" | "casino";
  count?: number;
  className?: string;
  label?: string;
}) {
  return (
    <div role="status" aria-label={label} className={cn("animate-pulse", className)}>
      {variant === "casino" ? (
        <div className="grid aspect-[16/9] place-items-center">
          <div className="aspect-[1.6] w-[80%] rounded-[50%] border-[14px] border-gold/15 bg-felt/20" />
        </div>
      ) : variant === "cards" ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: count }, (_, i) => <div key={i} className="h-56 rounded-2xl bg-white/5" />)}
        </div>
      ) : variant === "table" ? (
        <div className="space-y-2">
          <div className="h-10 rounded-xl bg-white/6" />
          {Array.from({ length: count }, (_, i) => <div key={i} className="h-14 rounded-xl bg-white/4" />)}
        </div>
      ) : (
        <div className="space-y-3">
          {Array.from({ length: count }, (_, i) => (
            <div key={i} className="h-4 rounded bg-white/6" style={{ width: `${92 - i * 14}%` }} />
          ))}
        </div>
      )}
      <span className="sr-only">{label}…</span>
    </div>
  );
}
