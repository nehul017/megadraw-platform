# REST API

All endpoints are mounted at `/api/v1`. Responses follow the shape
`{ success: true, data: ... }` on 2xx or `{ success: false, message, errors? }`
on error. JSON only.

## Conventions

- Authentication: `aether_session` HTTP-only cookie carries a JWT. Alternatively
  the API accepts `Authorization: Bearer <token>`.
- CSRF: `GET /auth/csrf` issues a non-HTTP-only `aether_csrf` cookie. The client
  must mirror its value on every unsafe request via the `x-csrf-token` header.
- Pagination: list responses carry `pagination: { page, pageSize, total, pages }`.
- Timestamps are ISO-8601 strings.

## Auth

### `GET /auth/csrf`
Issues the CSRF cookie and returns the token.
```json
{ "success": true, "data": { "csrfToken": "..." } }
```

### `POST /auth/register`
```json
{ "fullName": "...", "email": "...", "mobileNumber": "+1 555 010 2030",
  "password": "...", "confirmPassword": "...", "termsAccepted": true,
  "ageConfirmed": true, "confirmedMinAge": 18, "jurisdiction": "US", "username": "optional" }
```
Use GET /auth/signup-policy for the required minimum age and jurisdiction list. Returns access and refresh cookies and the public user. POST /auth/refresh rotates the refresh credential with CSRF protection.

### `POST /auth/login`
```json
{ "identifier": "email-or-username", "password": "...", "rememberMe": false }
```

### `POST /auth/logout`
Revokes the current session. Requires CSRF.

### `GET /auth/me`
Current user. 401 if no session.

### `POST /auth/forgot-password`, `POST /auth/reset-password`, `POST /auth/verify-email`, `POST /auth/resend-verification`
Documented in the repo validators.

## Tables

### `GET /tables?page=&pageSize=&search=&status=&sort=`
Paginated public tables. `sort` accepts `soonest`, `newest`, `capacity`.

### `GET /tables/:slug`
Returns `{ table, latestDraw, recentDraws, participantCount, isJoined }`. The detail, participant, join and leave paths accept either the canonical slug or the table's 24-character MongoDB ID.

### `GET /tables/:slug/participants?limit=`
Masked participant preview list.

### `POST /tables/:slug/join`
Session + verified email required. CSRF required.

### `POST /tables/:slug/leave`
Session required. CSRF required.

## Draws

### `GET /draws/upcoming?limit=`
### `GET /draws/history?limit=`
### `GET /draws/:id`
Returns `{ draw, table, results }`.
### `GET /draws/:id/verify`
Returns a `VerificationReport` (see `docs/draw-engine.md`).

## Member (`/me`, session required)

- `GET /me` — public user
- `GET /me/dashboard` — joined tables, upcoming draws, recent results
- `GET /me/participation` — joined tables with status
- `GET /me/results` — published wins and non-wins with `placement`, `verifiedAt`, `publishedAt`, `drawIdentifier` and `snapshotHash`. A missing verification time is not a successful check.
- `GET /me/activity` — audit entries authored by this user
- `GET /me/preferences`, `PATCH /me/preferences`, `POST /me/self-exclusion`
- `GET /me/sessions`
- `POST /me/sessions/revoke-others`
- `PATCH /me/profile`
- `PATCH /me/password`
- `GET /me/notifications`
- `PATCH /me/notifications/:id/read`
- `PATCH /me/notifications/read-all`

## Admin (`/admin`)

Staff permissions vary by endpoint. See security.md.

- `GET /admin/access`, `GET /admin/security`
- `GET /admin/dashboard` — overview counts + recent activity
- `POST /admin/tables` / `PATCH /admin/tables/:id` / `DELETE /admin/tables/:id`
- `POST /admin/tables/:id/open` / `/close`
- `GET /admin/tables`, `GET /admin/tables/:id`, `GET /admin/tables/:id/participants`, `POST /admin/tables/:id/cancel` (reason required)
- `POST /admin/tables/:id/participants/:participantId/release` — admins only, `{ "reason": "..." }` (3–240 characters). Only a suspended account's active seat can be released during registration. Records `table.seat.released` and notifies the member.
- `GET /admin/draws`, `GET /admin/draws/:id`
- `POST /admin/draws/:id/execute` / `/publish` / `/cancel`
- `GET /admin/draws/:id/verify` (report); `POST /admin/draws/:id/verify` (record verification before publication)
- `GET /admin/users`, `GET /admin/users/:id`, `PATCH /admin/users/:id`
  - Account detail accepts independent `participationPage` and `winsPage` query parameters, both defaulting to 1. Each list returns up to 30 records, newest first. `participationPagination` and `winsPagination` include page, pageSize, total and pages. Only published placements count toward wins.
- `GET /admin/audit-logs`
- `POST /admin/notifications/broadcast`
- `GET /admin/settings`, `PATCH /admin/settings`

## Winners & stats

- `GET /winners?limit=` — recent published placements
- `GET /stats` — platform totals (`registeredUsers`, `activeTables`,
  `completedDraws`, `totalWinners`, `isSample`)

## Health

- `GET /health` — includes Mongo state, env flags, uptime.

## Publishing and support

- GET /content: public site configuration and published entries. GET /content/manage?page=1 and PUT /content/manage require a verified, authorized editor; body: {kind,key,title,body,published}. Use published=false to retract an entry.
- POST /support/contact: guest ticket. POST /support/contact/thread and /support/contact/replies require the guest access details. Treat the access key as private.
- GET and POST /support/tickets: member list and new ticket. GET /support/tickets/:reference and POST /support/tickets/:reference/replies address one thread.
- GET /support/admin/tickets and /support/admin/tickets/:reference: staff queue. POST /support/admin/tickets/:reference/replies and PATCH /support/admin/tickets/:reference/status handle replies and resolution.
