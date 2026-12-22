# Architecture

This file is the top-level map. [docs/architecture.md](docs/architecture.md) covers the original auth, table and draw foundation in more depth.

```
frontend/  Next.js 16 App Router, React 19, Tailwind v4, three.js / @react-three/fiber / drei, framer-motion, socket.io-client
backend/   Express 5, Mongoose 9, Zod 4, Socket.IO; REST under /api/v1
e2e/       Playwright against a production Next build, an in-process API and an in-memory MongoDB replica set
```

## Request flow

- **Server components** call the API through `apiRequest(path, { session: true })`, which forwards the session cookie.
  - Member pages wrap calls in `memberData()`, which redirects to `/login` on 401.
  - Admin pages call `requireAdminUser(path)`, which enforces the role matrix in `features/admin/admin-sidebar.ts`.
- **Client mutations** go through `services/*.ts` with CSRF double-submit headers. Financial mutations also send an `idempotencyKey` body field (`newIdempotencyKey()`).
- The **backend** applies `authenticate` → role guards → Zod `validate` → controller → service. Services own all business rules; controllers only shape responses.

## Money (demo credits only)

```
WalletAccount (per user × kind × asset, plus system accounts)
   ▲ balances are a cache of…
LedgerTransaction (append-only, double-entry postings across `available` / `reserved` buckets)
```

- **Amounts** are integer minor units stored as `Decimal128` and handled as `bigint` (`utils/money.ts`). Internal credits use 2 decimals; crypto assets use the asset's own precision.
- **`ledger.service.post()`** writes a pending transaction, applies guarded balance updates and commits. Recovery completes or fails pending transactions, and `reconcile()` compares cached balances with summed postings per account and per asset.
- **Corrections** go through `compensate()`. It creates a reversing transaction linked by `reversalOf`, guarded by a unique index so it can only happen once.
- **Wallet separation:** internal (`DEMO_CREDIT`) and crypto accounts have different `kind` values and separate system accounts. No code path posts across kinds.
- **Crypto wallets** are display and simulation only. `simulateCryptoDeposit` is super-admin, development-only and flagged `simulated`. Deposits, withdrawals and participation are disabled by `lockedMoneyFlags`.

## Table economy lifecycle

```
join  ──► JOIN_FEE_RESERVE (+ BID_RESERVE)   available → reserved
bid   ──► BID_RESERVE                         available → reserved
leave ──► JOIN_FEE_RELEASE / BID_RELEASE      reserved  → available
cancel──► releases every reservation (refund settlement)
publish ─► payout.service.settleDraw():
           *_CAPTURE   reserved → prize pool
           PLATFORM_DEDUCTION, PRIZE_ALLOCATION (per winner), ROUNDING_REMAINDER
```

- **Settlement** is idempotent: there is one `Settlement` per draw, and every posting carries a deterministic idempotency key. It runs automatically after publication. Admins can re-run it from `/admin/draws/[id]`, but it cannot double-pay.
- **Allocation** is computed by `allocate()` in `payout.service.ts` from the frozen `configVersion`. It floors each share and reports the remainder. The client mirror in `frontend/src/lib/payout.ts` is used for previews only.
- **Financial lock:** economy fields and the winner count freeze once the status leaves draft/upcoming, someone joins, or `financialLockedAt` is set. Each change writes a `TableConfigVersion` snapshot.

## Draw engine

The engine is a commit-reveal CSPRNG over a frozen, ordered eligible roster. It runs in the backend worker with a distributed lock, then verifies independently before manual publication. Winners are never mapped to live seats in the UI, because the roster order differs from seat order. See [docs/draw-engine.md](docs/draw-engine.md).

## Realtime

Socket.IO rooms:
- **`table:<id>`** carries aggregates only: status, participant count, bid count and estimated pool.
- **`user:<id>`** carries that user's own notifications.
- **`draw:<id>`** carries clock and publication events.

Balances, ledger entries and identities are never broadcast (`finance.test.ts` asserts this).

## Frontend composition

- **`components/casino/`** holds the design system. `CasinoTable3D` lazy-loads `casino-table-scene.tsx` (an R3F canvas) with `ssr: false`. It detects WebGL, falls back to the CSS table on failure, honours `prefers-reduced-motion` (demand frameloop), and switches to a compact 8-seat layout below 768 px.
- **`features/tables/participation-flow.tsx`** is the join, bid and leave UI.
- **`features/admin/table-builder.tsx`** is the six-section builder.
- **`features/admin/finance-actions.tsx`** holds the staff ledger actions.
- **Styles** live in `src/styles/globals.css`: palette tokens under `@theme`, type scale (`.type-*`), and materials (`.felt`, `.gold-rail`, `.wood-rim`, `.casino-panel`, `.velvet-backdrop`).
