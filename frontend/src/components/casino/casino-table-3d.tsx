"use client";

import dynamic from "next/dynamic";
import { Component, useEffect, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { TableShape, TableTheme } from "@/types/finance";
import type { PublicParticipant } from "@/types/table";
import { CasinoTableFallback } from "./casino-table-fallback";
import { buildSeats } from "./seats";
import { TableCenterPlaque, type CasinoTableInfo } from "./table-center-plaque";

class SceneBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

const Scene = dynamic(() => import("./casino-table-scene").then((m) => m.CasinoTableScene), { ssr: false });

function webglAvailable() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

export function useCasinoMedia() {
  const [state, setState] = useState({ ready: false, webgl: false, reduced: false, compact: false });
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const narrow = window.matchMedia("(max-width: 767px)");
    const update = () =>
      setState((prev) => ({ ...prev, reduced: reduce.matches, compact: narrow.matches }));
    const frame = requestAnimationFrame(() => {
      setState({ ready: true, webgl: webglAvailable(), reduced: reduce.matches, compact: narrow.matches });
    });
    reduce.addEventListener("change", update);
    narrow.addEventListener("change", update);
    return () => {
      cancelAnimationFrame(frame);
      reduce.removeEventListener("change", update);
      narrow.removeEventListener("change", update);
    };
  }, []);
  return state;
}

export interface CasinoTable3DProps {
  shape?: TableShape;
  theme?: TableTheme;
  capacity: number;
  participants?: PublicParticipant[] | null;
  info: CasinoTableInfo;
  /** Seat number belonging to the viewer, if seated. */
  yourSeat?: number | null;
  /** Seat number → winner position, only from published backend results. */
  winners?: Map<number, number>;
  /** Force the CSS rendering (e.g. admin previews, many tables on one page). */
  flat?: boolean;
  /** Force compact density regardless of viewport. */
  compact?: boolean;
  className?: string;
}

export function CasinoTable3D({
  shape = "oval",
  theme = "emerald",
  capacity,
  participants,
  info,
  yourSeat,
  winners,
  flat = false,
  compact: forceCompact,
  className,
}: CasinoTable3DProps) {
  const media = useCasinoMedia();
  const compact = forceCompact ?? media.compact;
  const seats = buildSeats(capacity, participants, { compact, you: yourSeat, winners });
  const hiddenSeats = capacity - seats.length;
  const occupied = info.participantCount;
  const useWebgl = !flat && media.ready && media.webgl;
  // On phones the plaque sits under the table so it never covers seats.
  const plaqueInside = !compact;

  const fallback = (
    <CasinoTableFallback shape={shape} theme={theme} seats={seats} info={info} compact={compact} showPlaque={plaqueInside} />
  );

  return (
    <figure className={cn("relative", className)} data-testid="casino-table" data-shape={shape} data-renderer={useWebgl ? "webgl" : "css"}>
      <div className={cn("relative w-full", compact ? "aspect-[4/3]" : "aspect-[16/9]")}>
        {useWebgl ? (
          <SceneBoundary fallback={fallback}>
            <Scene
              shape={shape}
              theme={theme}
              seats={seats}
              info={info}
              reduced={media.reduced}
              compact={compact}
              showPlaque={plaqueInside}
            />
          </SceneBoundary>
        ) : (
          fallback
        )}
      </div>
      {!plaqueInside && (
        <div className="-mt-2 flex justify-center">
          <TableCenterPlaque info={info} />
        </div>
      )}
      <figcaption className="sr-only">
        {info.name}: {occupied} of {capacity} seats taken.
        {yourSeat ? ` You are in seat ${yourSeat}.` : ""}
        {winners && winners.size ? ` ${winners.size} winning seats highlighted.` : ""}
      </figcaption>
      {hiddenSeats > 0 && (
        <p className="mt-1 text-center type-meta">
          Showing {seats.length} of {capacity} seats{occupied > seats.length ? `. ${occupied - seats.length} more players are seated.` : ""}
        </p>
      )}
    </figure>
  );
}
