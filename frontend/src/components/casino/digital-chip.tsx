import { cn } from "@/lib/cn";

const chipTones = {
  gold: ["#d4a955", "#7d5a1f"],
  emerald: ["#23a36e", "#0b5a3c"],
  violet: ["#7a50e6", "#3d2380"],
  cyan: ["#3f7bd6", "#17366f"],
  crimson: ["#cf3f4b", "#6d1522"],
} as const;

export type ChipTone = keyof typeof chipTones;

// A casino chip rendered in SVG: edge spots, inlay ring and an optional value.
export function DigitalChip({
  value,
  tone = "gold",
  size = 44,
  className,
  label,
}: {
  value?: string;
  tone?: ChipTone;
  size?: number;
  className?: string;
  label?: string;
}) {
  const [face, edge] = chipTones[tone];
  const spots = Array.from({ length: 8 }, (_, i) => i * 45);
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn("shrink-0 drop-shadow-[0_4px_8px_rgba(0,0,0,.55)]", className)}
    >
      <circle cx="50" cy="50" r="48" fill={edge} />
      {spots.map((deg) => (
        <rect key={deg} x="45" y="2" width="10" height="16" rx="2" fill="#f8fafc" opacity=".9" transform={`rotate(${deg} 50 50)`} />
      ))}
      <circle cx="50" cy="50" r="34" fill={face} stroke="#f8fafc" strokeOpacity=".55" strokeWidth="2" strokeDasharray="4 4" />
      <circle cx="50" cy="50" r="27" fill={edge} opacity=".45" />
      {value ? (
        <text x="50" y="56" textAnchor="middle" fontSize={value.length > 4 ? 15 : 20} fontWeight="800" fill="#f8fafc" fontFamily="inherit">
          {value}
        </text>
      ) : (
        <circle cx="50" cy="50" r="9" fill="#f8fafc" opacity=".85" />
      )}
    </svg>
  );
}

export function compactCredits(value: string) {
  const n = Number(value);
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
  return n % 1 === 0 ? String(n) : n.toFixed(2);
}
