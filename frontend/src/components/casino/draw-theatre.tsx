import Image from "next/image";
import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { ballColor } from "./number-ball";

export interface GlobeBall {
  key: string;
  /** A published placement. Balls without one are blank, so nothing reads as a result. */
  number?: number;
}

// Where the balls settle, in ball widths from the centre of the globe.
const pile = [[0, 1.42], [-0.98, 1.12], [0.98, 1.12], [-0.5, 0.52], [0.52, 0.5], [-1.42, 0.28], [1.42, 0.26]];

const blanks: GlobeBall[] = pile.map((_, i) => ({ key: `blank-${i}` }));

function path(i: number, step: number) {
  const angle = i * 2.4 + step * (2.1 + (i % 3) * 0.5);
  const radius = 0.5 + ((i * 7 + step * 5) % 10) / 10;
  return `${(Math.cos(angle) * radius * 100).toFixed(0)}% ${(Math.sin(angle) * radius * 100).toFixed(0)}%`;
}

/**
 * The draw stage: a glass globe between velvet curtains. Purely a presentation
 * layer. It is handed published placements and never picks or orders winners.
 */
export function DrawTheatre({ balls = blanks, mixing = false, header, children, className }: {
  balls?: GlobeBall[]; mixing?: boolean; header?: ReactNode; children?: ReactNode; className?: string;
}) {
  return (
    <div className={cn("overflow-hidden rounded-xl border border-gold/40 bg-black shadow-lift", className)}>
      {/* The globe is placed in stage-height units, so the frame must never be wider than the 16:9 artwork. */}
      <div className="relative aspect-[4/5] sm:aspect-[4/3] lg:aspect-video" style={{ containerType: "size" }}>
        <Image src="/art/rooms/stage-draw.webp" alt="" fill sizes="(min-width: 1024px) 80vw, 140vw" loading="eager" className="object-cover" />
        <div aria-hidden className="absolute top-[35.8%] left-1/2 size-[24cqh] -translate-1/2">
          {balls.slice(0, pile.length).map((ball, i) => (
            <span
              key={ball.key}
              className={cn("lottery-ball absolute top-[38%] left-[38%] w-[24%] text-[2.1cqh] transition-[translate] duration-700", mixing && "tumble")}
              style={{
                aspectRatio: "1",
                translate: `${pile[i][0] * 100}% ${pile[i][1] * 100}%`,
                "--ball": ballColor(ball.number ?? i + 1),
                "--p0": path(i, 0), "--p1": path(i, 1), "--p2": path(i, 2), "--p3": path(i, 3), "--p4": path(i, 4),
                "--spin": `${1.1 + (i % 4) * 0.17}s`,
              } as CSSProperties}
            >
              <span>{ball.number ?? ""}</span>
            </span>
          ))}
          <span className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_30%_24%,rgb(255_255_255/32%),transparent_30%)]" />
        </div>
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-1/2 bg-[linear-gradient(0deg,rgb(3_5_4/92%),transparent)]" />
        {header && <div className="absolute inset-x-0 top-0 bg-[linear-gradient(180deg,rgb(3_5_4/80%),transparent)] p-4 pb-10 sm:p-6 sm:pb-14">{header}</div>}
        {children && <div className="absolute inset-x-0 bottom-0 flex flex-col items-center p-4 text-center sm:p-6">{children}</div>}
      </div>
    </div>
  );
}
