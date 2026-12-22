"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Crown, RotateCcw, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { credits } from "@/types/finance";

export interface RevealItem {
  placement: number;
  label: string;
  /** Credited demo amount from the server settlement, when settled. */
  amount?: string;
}

const tumble = ["#18d69a", "#d9b46a", "#8555ef", "#27d8dc", "#f87171", "#f0d48f", "#35e5ad", "#a78bfa"];

// Presentation only: the placements are published server results. Nothing here
// selects, orders or alters winners; replays show the same final list.
export function DrawAnimation({ items, title = "Draw reveal" }: { items: RevealItem[]; title?: string }) {
  const reduced = useReducedMotion();
  const [run, setRun] = useState(0);
  const [phase, setPhase] = useState<"mixing" | "revealing" | "done">(reduced ? "done" : "mixing");
  const [shown, setShown] = useState(reduced ? items.length : 0);

  useEffect(() => {
    if (reduced) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    timers.push(setTimeout(() => { setShown(0); setPhase("mixing"); }, 0));
    const mix = 1800;
    const step = Math.max(350, Math.min(900, 4200 / Math.max(1, items.length)));
    timers.push(setTimeout(() => setPhase("revealing"), mix));
    items.forEach((_, i) => timers.push(setTimeout(() => setShown(i + 1), mix + step * (i + 1))));
    timers.push(setTimeout(() => setPhase("done"), mix + step * (items.length + 1)));
    return () => timers.forEach(clearTimeout);
  }, [run, items, reduced]);

  const visible = items.slice(0, Math.min(shown, 12));
  return (
    <section className="relative overflow-hidden rounded-3xl border border-gold/30 p-5 sm:p-7" aria-labelledby="draw-reveal-title">
      <div className="felt absolute inset-0 opacity-90" aria-hidden />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,rgb(0_0_0/55%))]" aria-hidden />
      <div className="relative">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="draw-reveal-title" className="flex items-center gap-2 type-label text-gold"><Sparkles className="size-4" />{title}</h2>
          {!reduced && phase === "done" && (
            <Button size="sm" variant="outline" onClick={() => setRun((r) => r + 1)}><RotateCcw className="size-4" /> Replay</Button>
          )}
        </div>

        <div className="relative mx-auto mt-5 grid h-36 w-36 place-items-center rounded-full border-4 border-gold/60 bg-black/35 shadow-[inset_0_0_30px_rgba(0,0,0,.7),0_0_40px_rgba(217,180,106,.25)] sm:h-44 sm:w-44" aria-hidden>
          {tumble.map((color, i) => (
            <motion.span
              key={`${run}-${color}`}
              className="absolute size-7 rounded-full sm:size-8"
              style={{ background: `radial-gradient(circle at 35% 30%, #fff 0 10%, ${color} 45%, color-mix(in srgb, ${color} 45%, #000))` }}
              animate={phase === "mixing" && !reduced
                ? { x: [0, 34 * Math.cos(i), -30 * Math.sin(i * 2), 20 * Math.cos(i * 3), 0], y: [0, -28 * Math.sin(i), 32 * Math.cos(i * 2), -18 * Math.sin(i), 0] }
                : { x: 38 * Math.cos((i / tumble.length) * Math.PI * 2), y: 38 * Math.sin((i / tumble.length) * Math.PI * 2) }}
              transition={phase === "mixing" ? { duration: 0.9, repeat: Infinity, ease: "easeInOut", delay: i * 0.05 } : { duration: 0.6 }}
            />
          ))}
          <span className="relative z-10 rounded-full bg-black/70 px-2 py-0.5 text-[10px] font-bold tracking-widest text-gold uppercase">
            {phase === "mixing" ? "Mixing" : phase === "revealing" ? "Revealing" : "Final"}
          </span>
        </div>

        <ol className="mt-6 grid gap-2 sm:grid-cols-2" aria-live="polite">
          <AnimatePresence initial={false}>
            {visible.map((item) => (
              <motion.li
                key={`${run}-${item.placement}`}
                initial={reduced ? false : { opacity: 0, y: 14, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ type: "spring", stiffness: 260, damping: 22 }}
                className={cn(
                  "flex items-center gap-3 rounded-2xl border bg-black/45 p-3 backdrop-blur",
                  item.placement === 1 ? "border-gold/60 shadow-[0_0_30px_rgba(217,180,106,.25)]" : "border-white/10",
                )}
              >
                <span className={cn("grid size-10 shrink-0 place-items-center rounded-full text-sm font-extrabold",
                  item.placement === 1 ? "bg-gold text-[#1a1105]" : "bg-white/10 text-paper")}>
                  {item.placement === 1 ? <Crown className="size-4" /> : `#${item.placement}`}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{item.label}</span>
                  <span className="text-xs text-mist">Winner {item.placement}</span>
                </span>
                {item.amount && <span className="type-money text-gold">{credits(item.amount)}</span>}
              </motion.li>
            ))}
          </AnimatePresence>
        </ol>
        {items.length > 12 && phase === "done" && (
          <p className="mt-3 text-xs text-mist">Showing the first 12 of {items.length} placements. The full list is below.</p>
        )}
        <p className="mt-4 text-xs text-white/60">This animation replays the verified, published result. It never draws or changes winners.</p>
      </div>
    </section>
  );
}
