# API Documentation

- **Base URL:** `/api/v1`. Responses use `{ success: true, data }` or `{ success: false, message, errors? }`.
- **Auth:** the session lives in an HTTP-only cookie. Every mutating request must send the CSRF double-submit header.
- **Errors:** `400` validation, `401` unauthenticated, `403` role/eligibility, `404`, `409` conflict (capacity, financial lock, duplicate), `429` rate limit, `503` maintenance.
- **Money fields** are decimal strings (for example `"12.50"`). Request bodies accept credits with at most two decimals.

Auth, content, support and the original table/draw endpoints are described in [docs/api-documentation.md](docs/api-documentation.md) and [docs/authentication.md](docs/authentication.md). This file lists the whole surface and details the economy endpoints.

## Public

| Method | Path | Notes |
|---|---|---|
| GET | `/health` | Liveness and database state |
| GET | `/stats` | Aggregate platform stats |
| GET | `/content` | Published content, FAQ and banners |
| GET | `/tables` | `page, pageSize≤48, search, status, featured, available, sort=soonest\|newest\|capacity` |
| GET | `/tables/:slug` | Table, `economy`, `economyStats` (aggregates). With a session it also returns the caller's `membership` and `allocations` |
| GET | `/tables/:slug/participants` | Public seats: seat number, initial, avatar colour, `hasBid` |
| GET | `/draws/upcoming`, `/draws/history` | Draw listings |
| GET | `/draws/:id` | Draw, published results, `economy`, `settlement`, `allocations` (public fields) |
| GET | `/draws/:id/verify` | Independent replay of the published seed |
| GET | `/winners` | Published winners (display initials only) |

## Member (authenticated)

| Method | Path | Body / query | Notes |
|---|---|---|---|
| POST | `/tables/:slug/join` | `{ bidAmount?, idempotencyKey? }` | Reserves the joining fee and optional bid as separate ledger transactions. Retrying with the same key returns the original result |
| POST | `/tables/:slug/bids` | `{ amount, idempotencyKey }` | Only before the bid deadline. Limited by min/max/increment and `maxBidsPerUser` |
| POST | `/tables/:slug/leave` | | Releases all reservations while registration is open |
| GET | `/me/wallets` | | `{ internal, crypto: [{ asset, account }], policy }` |
| POST | `/me/wallets/internal/demo-grant` | `{ idempotencyKey? }` | Daily demo credits. Disabled in production unless `DEMO_CREDITS_ENABLED=true`. Capped balance |
| GET | `/me/transactions` | `page, pageSize, kind, type` | Own postings only (`availableChange`, `reservedChange`) |
| GET | `/me/bids` | `page, pageSize` | |
| GET | `/me/allocations` | | Demo prizes credited to the caller |
| GET | `/me`, `/me/dashboard`, `/me/participation`, `/me/results`, `/me/activity` | | Profile and history |
| GET/PATCH | `/me/preferences`; POST `/me/self-exclusion`; PATCH `/me/profile`, `/me/password` | | |
| GET | `/me/sessions`; POST `/me/sessions/revoke-others` | | |
| GET | `/me/notifications`; PATCH `/me/notifications/:id/read`, `/me/notifications/read-all` | | |

## Admin (`/admin`, staff only)

**Role keys:**
- **S** – super_admin
- **A** – admin
- **M** – moderator
- **Sup** – support (support queue only)

| Method | Path | Roles | Notes |
|---|---|---|---|
| GET | `/admin/dashboard` | S A M Sup | |
| GET | `/admin/tables`, `/admin/tables/:id` | S A M | |
| POST | `/admin/tables` | S A | Body may include `category, shape, theme, imageUrl, eligibility, minParticipants, economy` |
| PATCH | `/admin/tables/:id` | S A | `409` if economy/winner changes are attempted after the financial lock. Writes a config version |
| DELETE | `/admin/tables/:id` | S A | Drafts only |
| POST | `/admin/tables/:id/open`, `/close`, `/cancel` | S A | Cancel refunds every reservation |
| GET | `/admin/tables/:id/participants`; POST `…/participants/:pid/release` | S A | |
| GET | `/admin/tables/:id/bids` | S A M | Bid list with totals |
| GET | `/admin/tables/:id/versions` | S A M | Configuration history |
| GET | `/admin/draws`, `/admin/draws/:id`, `/admin/draws/:id/verify` | S A M | |
| POST | `/admin/draws/:id/execute`, `/verify`, `/publish`, `/cancel` | S A | Publish triggers settlement |
| GET/PATCH | `/admin/users`, `/admin/users/:id` | S A | |
| GET | `/admin/audit-logs`, `/admin/security` | S A | |
| POST | `/admin/notifications/broadcast` | S A | |
| GET/PATCH | `/admin/settings` | S | Money flags are not editable |
| GET | `/admin/wallets`, `/admin/wallets/reconciliation` | S A | Balances by ledger, policy, reconciliation report |
| POST | `/admin/wallets/credits` | S | `{ userId, amount, reason, idempotencyKey }` demo-credit allocation |
| GET | `/admin/transactions` | S A | `page, pageSize, kind, type, userId, tableId, state` |
| POST | `/admin/transactions/:id/reverse` | S | `{ reason }`. Compensating entry, at most once. Only for grants, allocations and simulated deposits |
| GET | `/admin/payouts`, `/admin/payouts/draws/:id` | S A | Settlements and per-winner allocations |
| POST | `/admin/payouts/draws/:id/settle` | S A | Idempotent re-run |
| GET | `/admin/compliance` | S A | Locked flags, prerequisites, controls, replica-set status |
| GET | `/admin/crypto/transfers` | S A | |
| POST | `/admin/crypto/simulate-deposit`, `/admin/crypto/transfers/:id/confirm` | S | Development only, flagged `simulated`; refused in production |

Support tickets (`/support/*`, `/support/admin/*`) are documented in [docs/api-documentation.md](docs/api-documentation.md).

## Socket.IO events

| Event | Room | Payload |
|---|---|---|
| `table:updated`, `table:participant_joined`, `table:participant_left`, `table:bid_activity` | `table:<id>` | Re-read public snapshot: `{ tableId, status, registrationOpen, currentParticipants, maxParticipants, drawScheduledAt, bidCount, estimatedPool, serverTime }`. No identities or per-player amounts |
| `table:unavailable` | `table:<id>` | Table became non-public; subscribers are removed |
| `draw:<lifecycle>` (e.g. `draw:published`) | `table:<id>`, `draw:<id>` | `{ drawId, tableId, status, scheduledAt, publishedAt, serverTime }`. Results are fetched over REST after publication |
| `user:notification` | the user's own socket | `{ unread, item, readId }` |
| `server:time` | all | Clock sync |
