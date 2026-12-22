import { cn } from "@/lib/cn";

export function FormStatus({
  message,
  tone,
  className,
}: {
  message: string;
  tone: "error" | "ok" | "success" | "info";
  className?: string;
}) {
  const classes = {
    error: "border-rose/40 bg-[#35141a] text-[#ffc9c4]",
    ok: "border-accent/40 bg-accent/12 text-accent-soft",
    success: "border-accent/40 bg-accent/12 text-accent-soft",
    info: "border-gold/40 bg-gold/12 text-gold-bright",
  } as const;

  return (
    <p
      className={cn(
        "rounded-lg border px-4 py-3",
        classes[tone],
        className,
      )}
      role={tone === "error" ? "alert" : "status"}
    >
      {message}
    </p>
  );
}
