# MegaDraw authentication

The Express API owns authorization and session state. Next.js forwards the short-lived access cookie for server-rendered account requests. The browser never receives an access or refresh credential in JSON or stores one in local storage.

## Configuration

- Set `CLIENT_URL` to the allowed, comma-separated frontend origins. The first origin is used for email links. Set `NEXT_PUBLIC_SITE_URL` to the browser-facing origin if the Next server receives an internal hostname.
- Serve the frontend and API on the same hostname for host-only cookies and SSR. Localhost on different ports works. For separate upstream hosts, set `NEXT_PUBLIC_API_URL=/api/v1` and `API_PROXY_TARGET` to the backend origin to use the existing rewrite. Use HTTPS in production.
- Keep `COOKIE_NAME`, `REFRESH_COOKIE_NAME`, `CSRF_COOKIE_NAME` in sync with the frontend's corresponding `NEXT_PUBLIC_*` names. Defaults remain `aether_session`, `aether_refresh`, `aether_csrf` for compatibility. These are names, not credentials.
- Generate a private, random `JWT_SECRET` of at least 32 bytes for production. Do not put it in any `NEXT_PUBLIC_*` variable. JWTs issued before the issuer and audience checks were added require a new sign-in. Old embedded verification/reset links also need to be reissued.
- Configure the email service (`EMAIL_FROM` and `EMAIL_API_KEY` or `RESEND_API_KEY`) before onboarding. Without delivery, users cannot complete verification or reset their password. Authentication never returns the link to the client. Redact query strings on verification and reset routes in upstream logs.

## API flows

Paths below are relative to `/api/v1/auth`. All writes require an allowed `Origin` (or matching `Referer`), the CSRF cookie and its exact value in `x-csrf-token`. Call `GET /csrf` with credentials before the first write. Registration and login replace the CSRF cookie; use the new value on subsequent writes.

1. `GET /signup-policy` supplies `allowSignups`, `minAge`, `requireEmailVerification` and eligible ISO 3166-1 alpha-2 country codes. `POST /register` accepts `fullName`, optional `username`, `email`, `mobileNumber`, `password`, `confirmPassword`, `termsAccepted: true`, `ageConfirmed: true`, `confirmedMinAge` and `jurisdiction`. The API rechecks current settings, enforces an 18-year floor, rejects mismatched age thresholds (omitted means 18), and gives the block list priority. These are self-declarations, not identity, age or location verification.
2. Registration establishes a session and sends a 24-hour email link. The `/verify-email` page requires explicit confirmation before `POST /verify-email` consumes the link. Signed-in members can `POST /resend-verification`. Members can sign in before verification; the configured verification requirement applies to joining tables.
3. `POST /login` accepts `identifier` (email or username), `password` and optional `rememberMe`. Passwords use Argon2id with 19 MiB, two iterations and one lane. Five failed attempts lock sign-in for 15 minutes (`423`, `/account-locked`). A successful password reset clears the temporary lock, not an administrative suspension.
4. `GET /me` returns allowlisted member fields. `POST /refresh` atomically swaps the current refresh digest for a new digest on a live, unrevoked session. A second use of the same credential fails with `401`. `POST /logout` revokes the current session even when only the refresh cookie remains, and clears all three cookies.
5. `POST /forgot-password` accepts `email` and uses the same message for known and unknown accounts. `POST /reset-password` takes `token`, `password` and `confirmPassword`. The link expires in one hour. Reset and authenticated password change revoke all sessions. `GET /api/v1/me/sessions` lists sessions and `POST /api/v1/me/sessions/revoke-others` preserves the current one.

## Session and link storage

Access JWTs are HS256, issuer `megadraw`, audience `megadraw-api`, with a default `ACCESS_TOKEN_MINUTES=15` (1–60). The API checks the session ID and user ID, expiry, revocation, current account state and role. Access and refresh cookies are HttpOnly, SameSite=Lax, path `/`, and Secure in production. CSRF is intentionally readable by the browser.

Each session stores only a SHA-256 digest of a random 256-bit refresh token. The absolute expiry is fixed at login (`SESSION_DAYS=1`, or `SESSION_REMEMBER_DAYS=30`); refresh never extends it. Existing access JWTs remain usable until expiry unless revoked. Browser requests coalesce refresh attempts and retry once on an authentication failure. For SSR, `frontend/src/proxy.ts` renews missing or nearly expired access cookies before rendering, updates the forwarded request and relays both Set-Cookie headers. Cookie decoding there is an expiry hint, not authorization. Missing credentials lead to sign-in; failed renewal on a protected route leads to `/session-expired`.

`email_verification_tokens` and `password_reset_tokens` each have one digest per user. A new link supersedes the last one. Consumption is atomic and checks expiry independently of MongoDB's asynchronous TTL cleanup. Ensure unique and TTL indexes are provisioned on these collections and `sessions` before accepting traffic.

## Operations and tests

The shared notification service handles welcome, verification, sign-in, lockout, password and session-revocation notices. Audit events omit passwords and link values. Per-IP limits over 15 minutes are 300 general requests, 15 registrations, 20 unsuccessful login/verification/reset completions combined, five reset requests, five resends and 60 failed refreshes. These counters and concurrent refresh coalescing are process-local; use shared edge limits for multiple instances. The MongoDB lock and rotation checks are shared across instances.

From `backend`, run `npm test -- src/__tests__/auth.test.ts`. The test setup starts an isolated MongoMemoryServer; set `MONGOMS_SYSTEM_BINARY` to an installed `mongod` to avoid downloads. Tests stub mail delivery. For a deployment smoke test with an isolated database, sign in, wait for the short access lifetime, reload a protected page and check that the page remains authenticated and both HttpOnly cookies are renewed. Then sign out and confirm the protected page requires authentication again.

## Visitor and member pages

`frontend/src/proxy.ts` guards `/lobby`, `/dashboard` and `/admin`. On public pages it renews the session only for full page loads, so link prefetches never spend the single-use refresh token. It also marks requests for `/`, `/login` and `/signup`; the root layout checks the user with the API and redirects signed-in people before any HTML is sent (`frontend/src/services/entrance.ts`). A stale cookie alone never redirects anyone away from those pages.
