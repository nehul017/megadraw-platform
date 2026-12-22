import type { PublicDraw, PublicWinner, VerificationReport } from "@/types/table";

export type Proof = VerificationReport & {
  algorithm: string;
  snapshot: string[];
  winningTokens: string[];
};

const encode = new TextEncoder();
const isHash = (value: string) => /^[a-f0-9]{64}$/.test(value);

async function hash(value: string) {
  const bytes = await crypto.subtle.digest("SHA-256", encode.encode(value));
  return Array.from(new Uint8Array(bytes), n => n.toString(16).padStart(2, "0")).join("");
}

// Deliberately independent of the API's verification verdict and computed indices.
export async function replayInBrowser(proof: Proof, draw: PublicDraw, results: PublicWinner[]) {
  const { snapshot, seedReveal, participantsSnapshotHash, winnerCount } = proof;
  if (proof.algorithm !== "megadraw-v1" || draw.id !== proof.drawId ||
      draw.identifier !== proof.identifier || draw.status !== "published" ||
      !isHash(seedReveal) || seedReveal !== draw.seedReveal || proof.seedCommitment !== draw.seedCommitment ||
      await hash(seedReveal) !== draw.seedCommitment ||
      snapshot.length !== draw.participantsSnapshotCount || snapshot.length !== proof.participantsSnapshotCount ||
      !snapshot.every((token, i) => isHash(token) && (!i || token > snapshot[i - 1])) ||
      participantsSnapshotHash !== draw.participantsSnapshotHash ||
      await hash(snapshot.join(":")) !== participantsSnapshotHash ||
      winnerCount !== draw.winnerCount || winnerCount !== results.length || winnerCount < 1 ||
      winnerCount > snapshot.length || winnerCount !== proof.storedWinners.length ||
      winnerCount !== proof.winningTokens.length) return false;
  const key = await crypto.subtle.importKey(
    "raw", Uint8Array.from(seedReveal.match(/../g)!, byte => parseInt(byte, 16)),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"],
  );
  const message = new Uint8Array(68);
  message.set(encode.encode(participantsSnapshotHash));
  const pool = snapshot.map((_, i) => i);
  let counter = 0;
  for (let i = 0; i < winnerCount; i++) {
    let word: number;
    do {
      new DataView(message.buffer).setUint32(64, counter++);
      word = new DataView(await crypto.subtle.sign("HMAC", key, message)).getUint32(0);
    } while (word >= Math.floor(2 ** 32 / pool.length) * pool.length);
    const slot = word % pool.length;
    const index = pool[slot];
    const row = results[i] as PublicWinner & { token: string };
    if (row.placement !== i + 1 || row.participantIndex !== index || proof.storedWinners[i] !== index ||
        proof.winningTokens[i] !== snapshot[index] || row.token !== snapshot[index] ||
        row.displayName !== `Entry ${snapshot[index].slice(0, 10).toUpperCase()}`) return false;
    pool[slot] = pool[pool.length - 1];
    pool.pop();
  }
  return true;
}
