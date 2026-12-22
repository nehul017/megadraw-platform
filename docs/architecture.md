# MegaDraw — Architecture

MegaDraw is a premium table-based draw platform. Each table has a configured capacity
and winner count. When the draw window closes, a cryptographic draw engine selects
winners deterministically from a sealed seed and the frozen participant list.

The system has three independent processes:

- **frontend/** — Next.js 16 App Router, React 19, Tailwind CSS v4.
- **backend/** — Express 5 + Socket.IO + Mongoose, written in TypeScript.
- **MongoDB** — the single source of truth for users, tables, draws, and audits.

## Frontend

- App Router with SSR by default. `export const dynamic = "force-dynamic"` is set on
  pages that read session cookies so private data is never cached.
- Public marketing pages render as Server Components with streaming hints
  (`Suspense` + loading states).
- Client Components (`"use client"`) handle forms, countdowns, Socket.IO
  subscriptions, and interactive admin controls.
- API calls use a thin `apiRequest` helper. Server Components forward only the
  access cookie on session requests; the browser uses `NEXT_PUBLIC_API_URL`. A relative `/api/v1` base uses the Next.js rewrite. See deployment.md for per-client IP accounting behind a proxy.
- CSRF: `GET /auth/csrf` seeds a double-submit cookie and the browser mirrors
  the token on every unsafe request.
- Realtime: `useTableSocket` subscribes a Socket.IO room `table:{id}` and
  updates the live occupancy bar.
- Design system is a palette-driven Tailwind v4 theme defined in
  `frontend/src/styles/globals.css`. Component primitives live in
  `components/ui/`.

## Backend

Routes mount at `/api/v1`. The Express app uses Helmet, CORS (origin allow list),
JSON body-size caps, request sanitisation, rate limits, and origin + double-submit
CSRF.

### Public

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/health` | Liveness + Mongo + env status |
| `GET` | `/tables` | Paginated public tables with search/filter |
| `GET` | `/tables/:slug` | Table detail + latest draw + recent draws |
| `GET` | `/tables/:slug/participants` | Masked participant preview list |
| `GET` | `/draws/upcoming` | Scheduled draws |
| `GET` | `/draws/history` | Published draws |
| `GET` | `/draws/:id` | Draw detail with winners |
| `GET` | `/draws/:id/verify` | Public verification report |
| `GET` | `/winners` | Recent winners (masked) |
| `GET` | `/stats` | Platform statistics |

### Auth

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/auth/csrf` | Issues a CSRF double-submit cookie |
| `GET` | `/auth/signup-policy` | Allowed regions, registration and age policy |
| `POST` | `/auth/refresh` | Rotate a live refresh credential and renew access |
| `POST` | `/auth/register` | Argon2id password hash + session cookie |
| `POST` | `/auth/login` | Email or username + password |
| `POST` | `/auth/logout` | Revokes the current session |
| `GET` | `/auth/me` | Current public profile |
| `POST` | `/auth/forgot-password` | Starts password reset |
| `POST` | `/auth/reset-password` | Completes password reset |
| `POST` | `/auth/verify-email` | Confirms email |
| `POST` | `/auth/resend-verification` | Re-sends verification |

### Member (`/me`, session required)

Dashboard, participation history, personal results, activity feed, device sessions,
profile update, password change, notifications read/unread.

### Admin (`/admin`, route-specific permissions; see security.md)

Dashboard, tables CRUD, draws (list / execute / publish / cancel / verify), users
(list / detail / suspend / role update), audit log, broadcast notifications,
platform settings.

## Draw engine

See `docs/draw-engine.md`. In short:

1. On schedule: server generates `seed = randomBytes(32).toString("hex")`, writes
   `seedCommitment = SHA-256(seed)` publicly and keeps `seedSealed = seed` in a
   non-selectable field.
2. On execute: the participant list is frozen, hashed into
   `participantsSnapshotHash = SHA-256(sortedTokens.join(":"))` and winners are
   selected via Fisher–Yates driven by an HMAC-SHA-256 stream keyed by the seed.
   Rejection sampling avoids modulo bias.
3. An authorized verification records a replay against the locked snapshot before publication.
4. On publication the seed and ordered tokens become public. Recompute the indices independently and compare the placements. Published records cannot be cancelled or overwritten. Cancellation before publication needs a reason. Record any subsequent explanation as a separate audited announcement.

Registration is synchronized on reads and by a 15-second worker. AUTO_EXECUTE_DRAWS=true lets the server execute due, closed draws automatically; otherwise staff initiate execution. No automatic publication. A separate worker claims reminders for eligible members. The database holds unique claims, not a durable email retry queue.

The content API returns published plain text, never templates or drafts. Staff edit versions by placement in /admin/content. Support tickets are separate from public announcements and are scoped to their owner, authorized staff, or a guest reference and secret.

## Realtime

Socket.IO runs on the same HTTP server. Rooms:

- `table:{id}` — participant join/leave updates.
- `user:{id}` — personal notifications (auto-joined when the socket has an
  authenticated session cookie).
- `draw:{id}` — draw lifecycle events (schedule/execute/publish/cancel).

## Database

MongoDB via Mongoose. Collections and their key indexes are documented in
`docs/database-schema.md`.

## Security boundaries

- Admin APIs mounted under `/admin` are guarded by `requireAdmin`/`requireWriteAdmin`.
- Draw endpoints never accept client-submitted winner data.
- Audit log is append-only (`AuditLog` model) and is written on every sensitive action.
- All money-related features are controlled by `PlatformSettings` flags
  (`allowPaidEntry`, `allowDeposits`, `allowWithdrawals`, `allowRealMoneyPrizes`)
  and are locked to `false`.

## Local ports

- Frontend: `http://localhost:3000`
- Backend: `http://localhost:5010`
- Socket.IO: `ws://localhost:5010/socket.io`

`PORT`, `API_PROXY_TARGET`, and `NEXT_PUBLIC_API_URL` are env-configurable.
