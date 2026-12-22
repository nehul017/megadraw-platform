import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  computeSnapshotHash,
  selectWinnerIndices,
  sha256,
} from "../services/draw-engine.service";

describe("draw engine primitives", () => {
  it("selectWinnerIndices returns the requested number of distinct winners", () => {
    const seed = randomBytes(32).toString("hex");
    const snapshot = sha256("participants");
    const winners = selectWinnerIndices(100, 10, seed, snapshot);
    expect(winners).toHaveLength(10);
    expect(new Set(winners).size).toBe(10);
    for (const w of winners) {
      expect(w).toBeGreaterThanOrEqual(0);
      expect(w).toBeLessThan(100);
    }
  });

  it("selectWinnerIndices is deterministic for the same seed+snapshot", () => {
    const seed = "a".repeat(64);
    const snapshot = sha256("snap-A");
    const first = selectWinnerIndices(50, 5, seed, snapshot);
    const second = selectWinnerIndices(50, 5, seed, snapshot);
    expect(first).toEqual(second);
  });

  it("selectWinnerIndices diverges when the snapshot changes", () => {
    const seed = "b".repeat(64);
    const first = selectWinnerIndices(50, 5, seed, sha256("snap-A"));
    const second = selectWinnerIndices(50, 5, seed, sha256("snap-B"));
    expect(first).not.toEqual(second);
  });

  it("selectWinnerIndices rejects impossible parameters", () => {
    expect(() => selectWinnerIndices(5, 0, "a".repeat(64), "deadbeef")).toThrow();
    expect(() => selectWinnerIndices(3, 5, "a".repeat(64), "deadbeef")).toThrow();
  });

  it("computeSnapshotHash is order independent", () => {
    const ids = ["a1", "b2", "c3", "d4"];
    const shuffled = ["c3", "a1", "d4", "b2"];
    expect(computeSnapshotHash(ids)).toEqual(computeSnapshotHash(shuffled));
  });

  it("CSPRNG selection has an unbiased mean over many runs", () => {
    const participants = 20;
    const samples = 2000;
    const buckets = new Array<number>(participants).fill(0);
    for (let i = 0; i < samples; i += 1) {
      const seed = randomBytes(32).toString("hex");
      const indices = selectWinnerIndices(participants, 1, seed, sha256(`s-${i}`));
      buckets[indices[0]!] += 1;
    }
    // Expected ~100 per bucket; allow a wide tolerance for randomness.
    const min = Math.min(...buckets);
    const max = Math.max(...buckets);
    expect(min).toBeGreaterThan(samples / participants / 2);
    expect(max).toBeLessThan((samples / participants) * 2);
  });
});
