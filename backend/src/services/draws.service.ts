import { Settlement } from "../models/settlement.model";
import { PrizeAllocation } from "../models/prize-allocation.model";
import { publicEconomy } from "./economy";
import { serializeAllocation, serializeSettlement } from "./payout.service";
import { Types } from "mongoose";
import { Draw, type DrawDocument } from "../models/draw.model";
import { AuditLog } from "../models/audit-log.model";
import { DrawResult } from "../models/draw-result.model";
import { Table } from "../models/table.model";
import { AppError } from "../utils/app-error";
import { toPublicDraw, toPublicWinner } from "./table.serializer";

async function listedTables() {
  const tables = await Table.find({
    visibility: "public", participationMode: "free", status: { $nin: ["draft", "cancelled"] },
  }).select("_id").lean();
  return tables.map(table => table._id);
}

export async function drawResponse(draw: DrawDocument) {
  const table = await Table.findById(draw.tableId).select("name");
  return toPublicDraw(draw, table?.name ?? "Table");
}

export async function listUpcomingDraws(limit = 12) {
  const draws = await Draw.find({
    tableId: { $in: await listedTables() },
    status: { $in: ["scheduled", "locked", "processing"] },
  })
    .sort({ scheduledAt: 1 })
    .limit(Math.min(limit, 50));
  const tables = await Table.find({ _id: { $in: draws.map((d) => d.tableId) } });
  const tableById = new Map(tables.map((t) => [t._id.toString(), t]));
  return draws.map((draw) =>
    toPublicDraw(draw, tableById.get(draw.tableId.toString())?.name ?? "Table"),
  );
}

export async function listDrawHistory(limit = 24) {
  const draws = await Draw.find({ status: "published", tableId: { $in: await listedTables() } })
    .sort({ publishedAt: -1 })
    .limit(Math.min(limit, 50));
  const tables = await Table.find({ _id: { $in: draws.map((d) => d.tableId) } });
  const tableById = new Map(tables.map((t) => [t._id.toString(), t]));
  return draws.map((draw) =>
    toPublicDraw(draw, tableById.get(draw.tableId.toString())?.name ?? "Table"),
  );
}

export async function listAdminDraws(options: {
  status?: string;
  page?: number;
  pageSize?: number;
}) {
  const page = Math.max(1, options.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, options.pageSize ?? 20));
  const filter: Record<string, unknown> = {};
  if (options.status) filter.status = options.status;

  const [items, total] = await Promise.all([
    Draw.find(filter)
      .sort(options.status === "published" ? { publishedAt: -1 } : { scheduledAt: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize),
    Draw.countDocuments(filter),
  ]);

  const tables = await Table.find({ _id: { $in: items.map((d) => d.tableId) } });
  const tableById = new Map(tables.map((t) => [t._id.toString(), t]));

  return {
    items: items.map((d) => toPublicDraw(d, tableById.get(d.tableId.toString())?.name ?? "Table")),
    pagination: { page, pageSize, total, pages: Math.ceil(total / pageSize) },
  };
}

export async function getDrawDetail(drawId: string, admin = false) {
  if (!Types.ObjectId.isValid(drawId)) throw new AppError("Invalid draw id", 400);
  const draw = await Draw.findById(drawId);
  if (!draw) throw new AppError("Draw not found", 404);
  const table = await Table.findById(draw.tableId);
  if (!admin && (!table || table.status === "draft" || table.participationMode !== "free")) {
    throw new AppError("Draw not found", 404);
  }
  const published = draw.status === "published";
  const [results, settlement, allocations] = published ? await Promise.all([
    DrawResult.find({ drawId: draw._id }).sort({ placement: 1 }),
    Settlement.findOne({ drawId: draw._id }),
    PrizeAllocation.find({ drawId: draw._id }).sort({ winnerNumber: 1 }).limit(1000),
  ]) : [[], null, []];

  return {
    draw: toPublicDraw(draw, table?.name ?? "Table"),
    table: table
      ? {
          id: table._id.toString(),
          name: table.name,
          slug: table.slug,
          summary: table.summary,
          registrationOpen: table.registrationOpen,
          status: table.status,
        }
      : null,
    results: results.map((r) =>
      toPublicWinner(r, {
        tableName: table?.name ?? "Table",
        drawIdentifier: draw.identifier,
      }),
    ),
    economy: table ? publicEconomy(table.economy, draw.winnerCountSnapshot) : null,
    settlement: settlement ? serializeSettlement(settlement) : null,
    allocations: allocations.map((a) => serializeAllocation(a)),
  };
}

export async function getAdminDrawDetail(drawId: string, canAudit: boolean) {
  const detail = await getDrawDetail(drawId, true);
  if (!canAudit) return { ...detail, snapshot: [], logs: [], cancellationReason: null };
  const [privateDraw, events] = await Promise.all([
    Draw.findById(drawId).select("+frozen cancellationReason").orFail(),
    AuditLog.find({ entityType: "draw", entityId: drawId }).sort({ createdAt: -1 }).limit(100),
  ]);
  return {
    ...detail,
    snapshot: privateDraw.frozen?.entries.map(entry => entry.token) ?? [],
    configuration: privateDraw.frozen?.configuration ?? null,
    cancellationReason: privateDraw.cancellationReason || null,
    logs: events.map(event => ({
      id: String(event._id), at: event.createdAt.toISOString(), action: event.action,
      actorId: event.actorId ? String(event.actorId) : null,
      reason: event.metadata?.reason ?? null,
    })),
  };
}
