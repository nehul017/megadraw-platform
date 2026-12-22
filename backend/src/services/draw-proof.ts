import { createHash, createHmac } from "node:crypto";
import type { Types } from "mongoose";
import type { DrawDocument } from "../models/draw.model";
import { AppError } from "../utils/app-error";

export function sha256(input: string | Buffer) {
  return createHash("sha256").update(input).digest("hex");
}

export function entryToken(draw: DrawDocument, participantId: Types.ObjectId, userId: Types.ObjectId) {
  return createHmac("sha256", Buffer.from(draw.entryKey, "hex"))
    .update(`${draw.identifier}:${participantId}:${userId}`).digest("hex");
}

export function computeSnapshotHash(tokens: string[]) {
  return sha256([...tokens].sort().join(":"));
}

// A uint32 has 2^32 possible values, including zero. Reject the incomplete tail.
export function sampleIndex(size: number, next: () => number) {
  if (!Number.isSafeInteger(size) || size < 1 || size > 2 ** 32) throw new AppError("Invalid pool size", 400);
  const limit = Math.floor(0x1_0000_0000 / size) * size;
  let word: number;
  do { word = next(); } while (word >= limit);
  return word % size;
}

export function selectWinnerIndices(count: number, winners: number, seed: string, hash: string) {
  if (!Number.isInteger(count) || count > 10_000 || !Number.isInteger(winners) ||
      winners < 1 || winners > count || !/^[a-f0-9]{64}$/.test(seed) || !/^[a-f0-9]{64}$/.test(hash)) {
    throw new AppError("Invalid draw parameters", 400);
  }
  const pool = Array.from({ length: count }, (_, i) => i);
  const key = Buffer.from(seed, "hex");
  let counter = 0;
  const next = () => {
    const bytes = Buffer.alloc(4);
    bytes.writeUInt32BE(counter++);
    return createHmac("sha256", key).update(hash).update(bytes).digest().readUInt32BE();
  };
  return Array.from({ length: winners }, () => {
    const slot = sampleIndex(pool.length, next);
    const winner = pool[slot];
    pool[slot] = pool[pool.length - 1];
    pool.pop();
    return winner;
  });
}

export interface Projection {
  placement: number;
  participantIndex: number;
  token?: string;
  userId?: Types.ObjectId | null;
  tableId: Types.ObjectId;
  displayName: string;
}

export function alias(token: string) {
  return `Entry ${token.slice(0, 10).toUpperCase()}`;
}

// Never expose the directory, raw account identifiers, or a pre-release seed.
export function replay(draw: DrawDocument, rows?: Projection[]) {
  const published = draw.status === "published";
  const seed = (published ? draw.seedReveal : draw.seedSealed) || "";
  const entries = draw.frozen?.entries ?? [];
  const snapshot = entries.map(e => e.token);
  const hash = computeSnapshotHash(snapshot);
  const computedCommitment = sha256(seed);
  const commitmentOk = /^[a-f0-9]{64}$/.test(seed) && computedCommitment === draw.seedCommitment;
  const snapshotOk = /^[a-f0-9]{64}$/.test(draw.entryKey) && entries.length > 0 && entries.length <= 10_000 &&
    entries.length === draw.participantsSnapshotCount && hash === draw.participantsSnapshotHash &&
    new Set(entries.map(e => String(e.userId))).size === entries.length &&
    new Set(entries.map(e => String(e.participantId))).size === entries.length &&
    entries.every((e, i) => e.userId && e.participantId &&
      e.token === entryToken(draw, e.participantId, e.userId) &&
      (i === 0 || e.token > snapshot[i - 1]));
  const count = draw.winnerCountSnapshot;
  const computed = commitmentOk && snapshotOk && Number.isInteger(count) && count > 0 && count <= entries.length
    ? selectWinnerIndices(entries.length, count, seed, hash) : [];
  const frozen = draw.frozen?.indices ?? [];
  const stored = rows?.map(row => row.participantIndex) ?? [...frozen];
  const matches = computed.length > 0 && computed.length === frozen.length &&
    computed.length === stored.length && computed.every((index, i) => {
      const entry = entries[index];
      const row = rows?.[i];
      return frozen[i] === index && stored[i] === index && (!rows || (
        row?.placement === i + 1 && row.token === entry.token &&
        String(row.userId) === String(entry.userId) && String(row.tableId) === String(draw.tableId) &&
        row.displayName === alias(entry.token)
      ));
    });
  return {
    algorithm: "megadraw-v1",
    drawId: String(draw._id),
    identifier: draw.identifier,
    verified: matches && commitmentOk && snapshotOk,
    reason: !commitmentOk ? "Seed commitment mismatch"
      : !snapshotOk ? "Frozen participant snapshot missing or inconsistent"
      : !matches ? "Stored placements do not match the replay"
      : "Commitment, snapshot and placements match.",
    seedCommitment: draw.seedCommitment,
    seedReveal: published ? seed : "",
    computedCommitment,
    participantsSnapshotHash: draw.participantsSnapshotHash,
    participantsSnapshotCount: draw.participantsSnapshotCount,
    winnerCount: count,
    snapshot: published ? snapshot : [],
    computedWinners: published ? computed : [],
    storedWinners: published ? stored : [],
    winningTokens: published ? rows?.map(row => row.token ?? "") ?? [] : [],
    matches,
  };
}

export type VerificationReport = ReturnType<typeof replay>;
