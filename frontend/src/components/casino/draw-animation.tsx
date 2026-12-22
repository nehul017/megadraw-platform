"use client";

import { useReducedMotion } from "framer-motion";
import { Crown, RotateCcw } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { credits } from "@/types/finance";
import { DrawTheatre } from "./draw-theatre";
import { NumberBall } from "./number-ball";

export interface RevealItem {
  placement: number;
  label: string;
  /** Credited demo amount from the server settlement, when settled. */
  amount?: string;
}

const TRAY = 5;

// Presentation only: the placements are published server results. Nothing here
// selects, orders or alters winners; replays show the same final list.
export function DrawAnimation({ items, header }: { items: RevealItem[]; header?: ReactNode }) {
  const reduced = useReducedMotion();
  const [run, setRun] = useState(0);
  const [phase, setPhase] = useState<"mixing" | "revealing" | "done">(reduced ? "done" : "mixing");
  const [shown, setShown] = useState(reduced ? items.length : 0);

  useEffect(() => {
    if (reduced) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    timers.push(setTimeout(() => { setShown(0); setPhase("mixing"); }, 0));
    const mix = 2400;
    const step = Math.max(450, Math.min(1500, 7000 / Math.max(1, items.length)));
    timers.push(setTimeout(() => setPhase("revealing"), mix));
    items.forEach((_, i) => timers.push(setTimeout(() => setShown(i + 1), mix + step * (i + 0.4))));
    timers.push(setTimeout(() => setPhase("done"), mix + step * (items.length + 1)));
    return () => timers.forEach(clearTimeout);
  }, [run, items, reduced]);

  const done = phase === "done" || Boolean(reduced);
  const drawn = items.slice(0, done ? items.length : shown);
  const tray = done ? drawn.slice(0, TRAY) : drawn.slice(-TRAY);
  const spotlight = done ? items[0] : drawn.at(-1);
  const waiting = items.slice(drawn.length).map((item) => ({ key: String(item.placement), number: item.placement }));

  return (
    <section aria-label="Draw replay">
      <DrawTheatre header={header} balls={waiting} mixing={!done}>
        <ol aria-hidden className="mb-3 flex min-h-[4.5rem] items-end justify-center gap-2.5 sm:min-h-24 sm:gap-4">
          {tray.map((item) => (
            <li key={`${run}-${item.placement}`} className="ball-drop">
              <NumberBall placement={item.placement} size={64} className="max-sm:!size-13" />
            </li>
          ))}
        </ol>
        <div aria-live="polite" className="min-h-[5.5rem]">
          {spotlight ? (
            <div key={`${run}-${spotlight.placement}`} className="rise">
              <p className="flex items-center justify-center gap-2 font-bold text-gold-bright">
                {spotlight.placement === 1 && <Crown className="size-5" aria-hidden />}Winner {spotlight.placement}
              </p>
              <p className="type-table-title text-[clamp(1.4rem,3.4vw,2.6rem)] wrap-anywhere">{spotlight.label}</p>
              {spotlight.amount && <p className="mt-1 text-lg font-bold">{credits(spotlight.amount)} demo credits</p>}
            </div>
          ) : <p className="type-table-title text-paper/90">Mixing the balls</p>}
        </div>
        <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-sm text-paper/70">
          <span>This replays the published result. It never picks or changes winners.</span>
          {!reduced && done && (
            <Button size="sm" variant="outline" onClick={() => setRun((r) => r + 1)}><RotateCcw className="size-4" /> Watch again</Button>
          )}
        </div>
      </DrawTheatre>
    </section>
  );
}
