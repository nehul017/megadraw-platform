import type { DrawDocument } from "../models/draw.model";
import type { DrawResultDocument } from "../models/draw-result.model";
import type { TableDocument } from "../models/table.model";
import { publicEconomy } from "./economy";

export function toPublicTable(table: TableDocument) {
  return {
    id: table._id.toString(),
    name: table.name,
    slug: table.slug,
    summary: table.summary,
    description: table.description ?? "",
    rules: table.rules ?? "",
    bannerAccent: table.bannerAccent ?? "emerald",
    featured: Boolean(table.featured),
    maxParticipants: table.maxParticipants,
    currentParticipants: table.currentParticipants,
    winnerCount: table.winnerCount,
    status: table.status,
    registrationOpen: table.registrationOpen,
    registrationOpensAt: table.registrationOpensAt?.toISOString() ?? null,
    registrationClosesAt: table.registrationClosesAt?.toISOString() ?? null,
    drawScheduledAt: table.drawScheduledAt.toISOString(),
    visibility: table.visibility,
    participationMode: table.participationMode,
    isSample: table.isSample,
    category: table.category ?? "classic",
    shape: table.shape ?? "oval",
    theme: table.theme ?? "emerald",
    imageUrl: table.imageUrl ?? "",
    eligibility: table.eligibility ?? "",
    minParticipants: table.minParticipants ?? null,
    economy: publicEconomy(table.economy, table.winnerCount),
    configVersion: table.configVersion ?? 1,
    financialLockedAt: table.financialLockedAt?.toISOString() ?? null,
    createdAt: table.createdAt?.toISOString?.() ?? undefined,
    updatedAt: table.updatedAt?.toISOString?.() ?? undefined,
  };
}

export function toPublicWinner(
  result: DrawResultDocument,
  extras: { tableName: string; drawIdentifier: string },
) {
  return {
    id: result._id.toString(),
    drawId: result.drawId.toString(),
    token: result.token || null,
    displayName: result.token ? `Entry ${result.token.slice(0, 10).toUpperCase()}`
      : Number.isInteger(result.participantIndex) ? `Entry #${result.participantIndex + 1}` : "Archived placement",
    maskedIdentifier: "",
    tableName: extras.tableName,
    drawIdentifier: extras.drawIdentifier,
    placement: result.placement,
    participantIndex: result.participantIndex,
    publishedAt: result.publishedAt.toISOString(),
    isSample: result.isSample,
  };
}

export function toPublicDraw(draw: DrawDocument, tableName: string) {
  return {
    id: draw._id.toString(),
    identifier: draw.identifier,
    tableName,
    tableId: draw.tableId.toString(),
    scheduledAt: draw.scheduledAt.toISOString(),
    executedAt: draw.executedAt ? draw.executedAt.toISOString() : null,
    publishedAt: draw.publishedAt ? draw.publishedAt.toISOString() : null,
    status: draw.status,
    winnerCount: draw.winnerCountSnapshot,
    seedCommitment: draw.seedCommitment || "",
    verifiedAt: draw.verifiedAt?.toISOString() ?? null,
    seedReveal: draw.status === "published" ? draw.seedReveal || null : null,
    participantsSnapshotHash: draw.participantsSnapshotHash || null,
    participantsSnapshotCount: draw.participantsSnapshotCount || 0,
    isSample: draw.isSample,
  };
}
