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
    error: "border-[#ff8a8a]/25 bg-[#2a1418] text-[#ffb4b4]",
    ok: "border-accent/25 bg-accent/10 text-accent",
    success: "border-accent/25 bg-accent/10 text-accent",
    info: "border-gold/25 bg-gold/10 text-gold",
  } as const;

  return (
    <p
      className={cn(
        "rounded-2xl border px-4 py-3 text-sm",
        classes[tone],
        className,
      )}
      role={tone === "error" ? "alert" : "status"}
    >
      {message}
    </p>
  );
}
