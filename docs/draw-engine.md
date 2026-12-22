# MegaDraw demo draws

MegaDraw selects distinct placements for free demo entries. It does not take payments, award money or perform payouts. The browser reveals **published placements only**; replaying the animation does not run a draw.

## Operating a draw

1. Create a free table with a future draw time and fewer placements than seats. Scheduling generates a random 32-byte seed, encodes it as lowercase hex and commits to the **UTF-8 text** of that hex string with SHA-256. A separate random key is reserved for pseudonymous entries. Neither secret is selected by default. The partial unique index permits only one active draw per table.
2. Capture the public commitment from `/draws/:id`. The worker synchronizes registration every 15 seconds. With `AUTO_EXECUTE_DRAWS=true` it also claims due, closed draws outside maintenance; otherwise use **Execute draw** at `/admin/draws/:id`. `startDrawWorker()` returns a shutdown callback. No worker approves or publishes.
3. Execution requires the scheduled time to have arrived, `registrationOpen=false`, table status `closed`, and matching draw time and placement count. It considers only active registrations within the registration window. It re-checks member role, account activity, suspension, email policy, confirmed minimum age, jurisdiction and participation breaks. A missing account is not eligible. An insufficient pool leaves the draw scheduled and the table closed; cancel with a reason if it cannot proceed.
4. Execution freezes the table configuration (name, capacity, rules, winner count and timing), ordered entry directory and winner indices on the draw in one write. `processing` means the result exists privately, pending review. The table is `drawing`. Staff with write access can inspect the anonymous snapshot and draw log. **Verify result** replays the commitment, snapshot, private entry bindings and frozen placements. A successful POST records the approving actor and time. A GET never approves a draw.
5. **Publish** rechecks verification under lock, writes the result records, completes the table and releases the seed. Results cannot be edited, redrawn or cancelled. Scheduled or processing draws may instead be cancelled with a 3–240 character reason. The table closes permanently; the reason, actor and time are retained. No seed or placement is revealed on cancellation.

## HTTP contract

Paths below are relative to `/api/v1`. Admin writes require an authenticated write administrator and CSRF protection.

- `GET /draws/upcoming` and `GET /draws/history` list discoverable draws; history contains published draws only.
- `GET /draws/:id` returns `data.draw`, `data.table` and `data.results`. Results are empty before publication.
- `GET /draws/:id/verify` returns `data.report` only after publication (otherwise 409). A mismatch yields `verified: false`, not a replacement result. Older records without the private frozen directory cannot be certified.
- `GET /admin/draws` accepts `status`, `page`, `pageSize`. `GET /admin/draws/:id` adds the anonymous `snapshot`, frozen `configuration`, `logs` and `cancellationReason` for write administrators.
- `GET /admin/draws/:id/verify` is read-only. Prepublication reports omit the seed, snapshot entries and winner indices.
- `POST /admin/draws/:id/execute`, `/verify`, `/publish` and `/cancel` are separate actions. Only cancellation takes an input: `{"reason":"Insufficient eligible entries"}`. No endpoint accepts a seed, winner, participant list or manual placement.

## Independent verification (`megadraw-v1`)

Download the proof from the published draw, or save the public verification response. The following Python 3 program needs no network or MegaDraw code. Run `python3 verify.py proof.json COMMITMENT`, using the commitment saved before execution. Indices are zero-based; placement numbers start at one.

```python
import hashlib, hmac, json, sys

def check(ok):
    if not ok:
        raise SystemExit("Proof mismatch")

with open(sys.argv[1], encoding="utf-8") as file:
    obj = json.load(file)
r = obj["data"]["report"] if "data" in obj else obj
seed, entries = r["seedReveal"], r["snapshot"]
sha = lambda s: hashlib.sha256(s.encode("ascii")).hexdigest()
check(r["algorithm"] == "megadraw-v1")
check(len(seed) == 64 and sha(seed) == r["seedCommitment"] == sys.argv[2])
check(entries == sorted(set(entries)) and len(entries) == r["participantsSnapshotCount"])
check(all(len(t) == 64 and bytes.fromhex(t).hex() == t for t in entries))
digest = sha(":".join(entries))
check(digest == r["participantsSnapshotHash"])
pool = list(range(len(entries)))
check(0 < r["winnerCount"] <= len(pool) <= 10000)
counter, winners = 0, []
for _ in range(r["winnerCount"]):
    n = len(pool)
    while True:
        message = digest.encode("ascii") + counter.to_bytes(4, "big")
        counter += 1
        block = hmac.digest(bytes.fromhex(seed), message, "sha256")
        word = int.from_bytes(block[:4], "big")
        if word < (2**32 // n) * n:
            break
    slot = word % n
    winners.append(pool[slot])
    pool[slot] = pool[-1]
    pool.pop()
check(winners == r["storedWinners"])
check([entries[i] for i in winners] == r["winningTokens"])
for place, i in enumerate(winners, 1):
    print(place, i, "Entry", entries[i][:10].upper())
```

Compare the printed placements and indices to the published result. The HMAC key is the **decoded seed bytes**; the message is 64 ASCII hex characters followed by an unsigned big-endian 32-bit counter, starting at zero and advancing even on rejection. Discarding the incomplete tail of the 2³² possible words avoids modulo bias. Swap-removing the selected entry prevents repeats. The web client performs a separate Web Crypto replay against the displayed rows.

The public snapshot contains only draw-specific HMAC tokens. Internally each token binds the draw identifier, registration ID and user ID under the independent private entry key. The public report cannot establish who owns a token, whether every eligible person was included, or whether the operator withheld a draw. It proves reproducibility for this commitment and snapshot, not external randomness or operator independence. Neither database access controls nor secret encryption are provided by Mongoose `select: false`.

## Consistency, recovery and tests

- Atomic conditional writes claim `locked` with a unique owner. Duplicate completed requests do not redraw, duplicate placements, resend notifications or rewrite cancellation reasons. A racing operation can receive 409; refresh before retrying.
- Replica sets and sharded deployments use MongoDB transactions. A transaction failure is never retried without its guarantees. Use a replica set for crash-atomic operations.
- On standalone demo MongoDB, conditional writes compensate ordinary failures. Publication stages ordered, immutable rows; only an exact existing prefix can resume. The published draw status is the visibility barrier for winner feeds, counts and dashboard queries. A process crash between writes can leave a lock, staged rows or an incomplete audit transition. Inspect draw, table and audit state before manual recovery; never discard a frozen snapshot or regenerate its seed.
- Completion and publication notify eligible members after the database operation. Completion never indicates a placement. Delivery is best effort, not a durable outbox. Room events include `draw:completed`, `draw:verified`, `draw:published`, `draw:cancelled` and `table:updated`; consumers refresh server data.
- From `backend`, run `npm test -- src/__tests__/draw-engine.test.ts src/__tests__/draw-lifecycle.test.ts` and `DRAW_REPLICA=1 npm test -- src/__tests__/draw-lifecycle.test.ts`. Both use disposable MongoDB instances.
