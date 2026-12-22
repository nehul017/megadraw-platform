import { cn } from "@/lib/cn";
import { avatarColors } from "./seats";

export function PlayerAvatar({
  initial,
  color = "slate",
  size = "md",
  ring,
  className,
}: {
  initial?: string;
  color?: string;
  size?: "sm" | "md" | "lg";
  ring?: "gold" | "accent" | null;
  className?: string;
}) {
  const hex = avatarColors[color] ?? avatarColors.slate;
  return (
    <span
      aria-hidden
      className={cn(
        "relative grid shrink-0 place-items-center rounded-full font-bold text-[#08110d] select-none",
        size === "sm" ? "size-7 text-xs" : size === "lg" ? "size-14 text-xl" : "size-10 text-sm",
        ring === "gold" && "ring-2 ring-gold ring-offset-2 ring-offset-[#0b1a13]",
        ring === "accent" && "ring-2 ring-cyan ring-offset-2 ring-offset-[#0b1a13]",
        className,
      )}
      style={{
        background: `radial-gradient(circle at 32% 28%, #ffffffcc 0 8%, ${hex} 38%, color-mix(in srgb, ${hex} 55%, #000) 100%)`,
        boxShadow: `0 6px 16px rgb(0 0 0 / 45%), 0 0 0 1px rgb(0 0 0 / 35%)`,
      }}
    >
      {initial ?? ""}
    </span>
  );
}
