import { Draw } from "../models/draw.model";
import { PlatformSettings } from "../models/platform-settings.model";
import { Table } from "../models/table.model";
import { AppError } from "../utils/app-error";
import { executeDraw } from "./draw-engine.service";
import { syncTableRegistrations } from "./table.service";
import { recoverInterruptedJournals } from "./ledger.service";
import { resumeSettlements } from "./payout.service";

export async function runDueDraws(now=new Date()) {
  await syncTableRegistrations(now);
  if (await PlatformSettings.exists({key:"singleton",maintenanceMode:true})) return;
  const due = Draw.find({ status: "scheduled", scheduledAt: { $lte: now } })
    .sort({ scheduledAt: 1 }).select("tableId winnerCountSnapshot").cursor();
  for await (const draw of due) {
    const ready = await Table.exists({
      _id: draw.tableId, status: "closed", registrationOpen: false, participationMode: "free",
      currentParticipants: { $gte: draw.winnerCountSnapshot },
    });
    if (!ready) continue;
    try {
      await executeDraw({ drawId: String(draw._id) });
    } catch (error) {
      // A concurrent claim or an insufficient eligible pool leaves nothing to publish.
      if (!(error instanceof AppError && error.statusCode === 409)) {
        console.error(`Unable to execute draw ${draw._id}`);
      }
    }
  }
}

export function startDrawWorker() {
  let running = false;
  async function tick() {
    if (running) return;
    running = true;
    try {
      if (process.env.AUTO_EXECUTE_DRAWS === "true") await runDueDraws();
      else await syncTableRegistrations();
      await recoverInterruptedJournals();
      await resumeSettlements();
    } catch {
      console.error("Unable to scan scheduled draws");
    } finally {
      running = false;
    }
  }
  void tick();
  const timer = setInterval(tick, 15_000);
  timer.unref();
  return () => clearInterval(timer);
}
