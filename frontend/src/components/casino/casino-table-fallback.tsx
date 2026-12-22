import { cn } from "@/lib/cn";
import type { TableShape, TableTheme } from "@/types/finance";
import { CasinoPlayerSeat } from "./casino-player-seat";
import { seatPoint, tableGeometry, type SeatView } from "./seats";
import { TableCenterPlaque, type CasinoTableInfo } from "./table-center-plaque";

const ballColors = ["#4bcf96", "#e9bf69", "#a283ff", "#7fb0f5", "#f4827a"];

// Pure CSS rendering of the casino table. Used before WebGL loads, when WebGL is
// unavailable, and inside compact previews. Mirrors the 3D layout.
export function CasinoTableFallback({
  shape,
  theme,
  seats,
  info,
  compact = false,
  showPlaque = true,
  className,
}: {
  shape: TableShape;
  theme: TableTheme;
  seats: SeatView[];
  info: CasinoTableInfo;
  compact?: boolean;
  showPlaque?: boolean;
  className?: string;
}) {
  const geometry = tableGeometry[shape];
  const ratio = geometry.rx / geometry.rz;
  const radius = shape === "poker" ? "9999px" : "50%";
  return (
    <div className={cn("relative grid h-full w-full place-items-center", className)} style={{ containerType: "size" }}>
      <div
        className="relative"
        style={{ aspectRatio: String(ratio), width: `min(84cqw, calc(78cqh * ${ratio.toFixed(3)}))` }}
      >
        <div className="gold-rail absolute inset-0" style={{ borderRadius: radius }} />
        {shape === "vip" && (
          <div className="absolute -inset-[3%] -z-10 opacity-60 edge-glow" style={{ borderRadius: radius, boxShadow: "0 0 50px rgb(138 99 242 / 45%)" }} />
        )}
        <div className="wood-rim absolute inset-[2.2%]" style={{ borderRadius: radius }} />
        <div
          className="felt absolute inset-[6%] overflow-hidden"
          data-theme={theme}
          style={{ borderRadius: radius }}
        >
          <div className="absolute inset-[9%] border border-gold/35" style={{ borderRadius: radius }} />
          <div className="absolute top-[14%] left-1/2 flex -translate-x-1/2 gap-1" aria-hidden>
            {ballColors.map((color, i) => (
              <span
                key={color}
                className={cn("grid place-items-center rounded-full font-bold text-[#0b0b0b]", compact ? "size-3 text-[6px]" : "size-5 text-[8px]")}
                style={{ background: `radial-gradient(circle at 35% 30%, #fff 0 10%, ${color} 45%, color-mix(in srgb, ${color} 50%, #000))` }}
              >
                {compact ? "" : [7, 12, 3, 24, 9][i]}
              </span>
            ))}
          </div>
        </div>
        {showPlaque && (
          <div className="absolute inset-0 grid place-items-end justify-center pb-[13%]">
            <TableCenterPlaque info={info} compact={compact} />
          </div>
        )}
        <div role="list" aria-label="Seats" className="absolute inset-0">
          {seats.map((seat, index) => {
            const p = seatPoint(index, seats.length, shape);
            return (
              <div
                key={seat.seatNumber}
                className="absolute -translate-x-1/2 -translate-y-1/2"
                style={{ left: `${50 + p.x * 49}%`, top: `${50 + p.y * 50}%` }}
              >
                <CasinoPlayerSeat seat={seat} compact={compact} />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
