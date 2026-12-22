"use client";

import { LockKeyhole } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useDrawSocket } from "@/hooks/useTableSocket";
import { NumberBall } from "@/components/casino/number-ball";
import { FlapUnit } from "@/components/ui/countdown";
import { cn } from "@/lib/cn";
import { credits } from "@/types/finance";
import type { PublicDraw, PublicWinner } from "@/types/table";

export function DrawClock({ draw, live = false, size = "md" }: { draw: PublicDraw; live?: boolean; size?: "sm" | "md" | "lg" }) {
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

  if (draw.status === "cancelled") return <p className="text-lg font-bold text-rose">Cancelled. No results will be published.</p>;
  if (draw.status !== "scheduled" || (now && now >= scheduled)) {
    return <p className="flex items-center justify-center gap-2 text-lg font-bold text-gold-bright"><LockKeyhole className="size-5" aria-hidden />
      {draw.executedAt ? "Draw complete. Waiting for the result to be posted." : "Waiting for the draw to finish"}</p>;
  }
  const seconds = now === null ? 0 : Math.ceil((scheduled - now) / 1000);
  const values = [Math.floor(seconds / 86400), Math.floor(seconds / 3600) % 24,
    Math.floor(seconds / 60) % 60, seconds % 60];
  return (
    <div className="grid w-full max-w-md grid-cols-4 gap-2 sm:gap-3" role="timer" aria-label="Time until draw">
      {["Days", "Hours", "Min", "Sec"].map((unit, i) => (
        <FlapUnit key={unit} label={unit} size={size} value={now ? String(values[i]).padStart(2, "0") : "--"} />
      ))}
    </div>
  );
}

/** Winner cards. Shown only for a complete, published result. */
export function WinnerReveal({ draw, results, amounts }: { draw: PublicDraw; results: PublicWinner[]; amounts?: Map<number, string> }) {
  if (draw.status !== "published" || !draw.publishedAt || !draw.seedReveal ||
      results.length !== draw.winnerCount || results.some((row, i) => row.placement !== i + 1)) {
    return <p className="text-mist">A complete published result is not available.</p>;
  }
  return (
    <ol className="grid max-h-[44rem] gap-3 overflow-auto sm:grid-cols-2">
      {results.map((winner, i) => {
        const amount = amounts?.get(i + 1);
        return (
          <li key={winner.id} className={cn("grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-1 rounded-xl border p-4",
            i === 0 ? "room-felt border-gold-bright shadow-[0_0_40px_rgb(212_169_85/22%)] sm:col-span-2 sm:p-6" : "border-gold/25 bg-black/30")}>
            <NumberBall placement={i + 1} size={i === 0 ? 76 : 48} className="row-span-2" />
            <div className={cn("min-w-0", !amount && "row-span-2")}>
              <p className={cn("wrap-anywhere", i === 0 ? "type-table-title" : "text-lg font-bold")}>{winner.displayName}</p>
              <p className="text-sm text-paper/70">Place {winner.placement}, entry index {winner.participantIndex}</p>
            </div>
            {amount && (
              <p className="font-extrabold text-gold-bright">
                <span className={i === 0 ? "text-3xl" : "text-xl"}>{credits(amount)}</span>{" "}
                <span className="text-sm font-semibold text-paper/70">demo credits</span>
              </p>
            )}
          </li>
        );
      })}
    </ol>
  );
}
