# Security

## Authentication

- Passwords are stored as Argon2id hashes (`argon2` native bindings), never in
  plaintext and never returned by the API.
- Access tokens are JWT HS256 signed with `JWT_SECRET` (32+ bytes required). The
  token is stored in an HTTP-only, SameSite=Lax cookie. In production it is
  also `Secure`.
- Every token has a JTI which is also stored server-side in `sessions`.
  Logout and "revoke other sessions" mark the row as revoked; the authenticate
  middleware checks the session row on every request, so revocation is instant.
- CSRF uses a double-submit token (`aether_csrf`) plus origin check against
  `allowedOrigins`.
- Login accepts email **or** username.
- Password change and reset revoke all sessions, including the current one.

## Rate limiting

- Global IP rate limit via `express-rate-limit`.
- Auth routes use a stricter `authRateLimit` to blunt credential stuffing.

## Headers and transport

- `helmet()` sets conservative defaults.
- CORS is a strict allow list from `CLIENT_URL`.
- JSON body cap at 64 KB.
- Request sanitiser strips Mongo operator keys (`$`, `.`).

## Authorisation

- `requireAdmin` admits `support`/`moderator`/`admin`/`super_admin`.
- `requireWriteAdmin` restricts mutations to `admin`/`super_admin`.
- `requireSuperAdmin` protects settings. Only super admins can assign roles. Support staff manage tickets; moderators have read-only table and draw oversight. Staff verification is required by default.
- Draw endpoints never accept client-submitted winner data. The engine never
  reads from the request body for seed, snapshot, or result.

## Audit

Authentication, staff changes, entries, draw transitions, broadcasts and content writes produce audit events. The model rejects updates and deletes. Use insert/read-only database permissions for audit and result collections and export to independently controlled retention storage. Application controls alone do not prevent a database owner from modifying data. A standalone write followed by a failed audit is not atomic.

## Data boundaries

- `passwordHash`, `seedSealed`, and `tokenHash`-style fields are declared
  `select: false` so they never leak through generic queries or admin reads.
- Public proofs contain draw-specific entry tokens. User IDs and the eligible member directory are private. A commitment proves consistency with a seed, not the operator's choice of entropy or every eligibility decision.
- CSRF and CORS require exact browser origins. Send only same-origin cookies through a trusted reverse proxy. Do not put verification/reset links or support access keys in logs.

## Compliance and operations

The API rejects paid entries and settings cannot enable monetary features. The demo provider denies every financial request. Self-attested age and jurisdiction plus voluntary pauses are not KYC, geolocation or age verification. No financial launch is authorized. Each market needs legal approval, provider integration and independent review.

Before exposure, disable legacy demo staff and revoke their sessions, rotate secrets, configure TLS and email, review staff privileges and privacy retention, add staff MFA, secure the database and validate recovery. The built-in limiter and socket adapter are process-local.
