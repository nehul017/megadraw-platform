"use client";

import { motion, useReducedMotion } from "framer-motion";
import { LockKeyhole, RotateCcw, Trophy } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useDrawSocket } from "@/hooks/useTableSocket";
import { Button } from "@/components/ui/button";
import type { PublicDraw, PublicWinner } from "@/types/table";

export function DrawClock({ draw, live = false }: { draw: PublicDraw; live?: boolean }) {
  const socket = useDrawSocket(live && draw.status !== "cancelled" ? draw.id : null);
  const offset = socket?.clockOffsetMs || 0;
  const [now, setNow] = useState<number | null>(null);
  const router = useRouter();
  const scheduled = Date.parse(socket?.scheduledAt ?? draw.scheduledAt);
  useEffect(() => {
    if (draw.status === "cancelled") return;
    const tick = () => setNow(Date.now() + offset);
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [offset, draw.status]);
  useEffect(() => {
    if (!live || draw.status === "cancelled") return;
    if (socket && socket.status !== draw.status) router.refresh();
    const id = setInterval(() => {
      if (!document.hidden && Date.now() + offset >= scheduled) router.refresh();
    }, 30_000);
    return () => clearInterval(id);
  }, [draw.status, live, offset, router, scheduled, socket]);

  if (draw.status === "cancelled") return <p className="text-rose">Cancelled · No results will be published.</p>;
  if (draw.status !== "scheduled" || (now && now >= scheduled)) {
    return <p className="flex items-center gap-2 text-sm text-gold"><LockKeyhole className="size-4" />
      {draw.executedAt ? "Draw complete · Awaiting publication" : "Awaiting draw completion"}</p>;
  }
  const seconds = now === null ? 0 : Math.ceil((scheduled - now) / 1000);
  const values = [Math.floor(seconds / 86400), Math.floor(seconds / 3600) % 24,
    Math.floor(seconds / 60) % 60, seconds % 60];
  return (
    <div className="grid grid-cols-4 gap-1.5" role="timer" aria-label="Time until draw">
      {["Days", "Hours", "Min", "Sec"].map((unit, i) => (
        <div key={unit} className="rounded-xl border border-line bg-ink-2/70 py-3 text-center">
          <p className="text-xl font-semibold tabular-nums sm:text-2xl">{now ? String(values[i]).padStart(2, "0") : "––"}</p>
          <p className="text-[10px] tracking-wider text-mist uppercase">{unit}</p>
        </div>
      ))}
    </div>
  );
}

export function WinnerReveal({ draw, results }: { draw: PublicDraw; results: PublicWinner[] }) {
  const reduced = useReducedMotion();
  const [version, setVersion] = useState(0);
  if (draw.status !== "published" || !draw.publishedAt || !draw.seedReveal ||
      results.length !== draw.winnerCount || results.some((row, i) => row.placement !== i + 1)) {
    return <p className="text-sm text-mist">A complete published result is not available.</p>;
  }
  return (
    <div className="space-y-4">
      <ol key={version} className="max-h-[32rem] space-y-2 overflow-auto">
        {results.map((winner, i) => (
          <motion.li key={winner.id} initial={reduced ? false : { opacity: 0.25, y: 10 }}
            animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: Math.min(i, 8) * 0.12 }}
            className={`flex items-center gap-3 rounded-xl border p-3 ${i === 0 ? "border-gold/35 bg-gold/10" : "border-line bg-ink-2/60"}`}>
            <span className="min-w-9 text-center font-semibold text-gold">#{winner.placement}</span>
            <div className="min-w-0 flex-1">
              <p className="break-words text-sm font-semibold">{winner.displayName}</p>
              <p className="text-xs text-mist">Snapshot index {winner.participantIndex}</p>
            </div>
            {i === 0 && <Trophy className="size-5 text-gold" />}
          </motion.li>
        ))}
      </ol>
      {!reduced && <Button variant="outline" size="sm" onClick={() => setVersion(value => value + 1)}>
        <RotateCcw className="size-4" /> Replay reveal
      </Button>}
      <p className="text-xs text-mist">Replay shows the same final placements. It never draws new entries.</p>
    </div>
  );
}
