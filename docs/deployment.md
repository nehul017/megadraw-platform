# Deployment

This document covers running MegaDraw locally and the shape of a production
deployment. **No paid cloud resources are provisioned automatically.**

## Local development

Requirements: Node.js 22.14+, npm 10+, MongoDB 6+ (or Docker Desktop).

```sh
# install workspaces
npm install            # root wrapper runs install in frontend/ and backend/

# .env
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
# Set a random JWT_SECRET, Mongo URI and mail settings before startup.

# run both processes
npm run dev
```

- Backend starts on `http://localhost:5010` (or `PORT`).
- Socket.IO is exposed on `/socket.io` of the same server.
- Frontend starts on `http://localhost:3000` and proxies `/api/*` to the backend.
- Only development seeds sample members and tables on an empty catalog. Set SEED_DEMO=false for a clean database. Use a dedicated database, never a copy of production.
- The API waits for model indexes before starting workers or accepting requests. On an existing installation, back up the data and validate indexes in staging first. Legacy unnumbered examples are preserved but cannot be certified. A duplicate numbered placement, participant, or active draw must be reconciled from audit records; do not drop constraints or rewrite published outcomes to force startup.

### First administrator

Register a member and verify their email. From a trusted host, stop writes and run once:

```sh
BOOTSTRAP_ADMIN_EMAIL='your-verified-address@example.org' npm run bootstrap-admin --prefix backend
```

For production use the compiled command inside backend: `node dist/bootstrap-admin.js` with the same environment. Log in again. No default password is supplied. Do not reuse an old demo database: disable the legacy seeded administrator and revoke its sessions before migration. Production startup refuses an active legacy demo administrator.

### Environment variables

Backend (`backend/.env`):

| Var | Purpose |
| --- | --- |
| `NODE_ENV` | `development` \| `production` \| `test` |
| `PORT` | Example `5010`; set explicitly |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/megadraw` |
| `JWT_SECRET` | 32+ random bytes. Rotate to force logout. |
| `COOKIE_NAME` | Defaults to `aether_session` |
| `CSRF_COOKIE_NAME` | Defaults to `aether_csrf` |
| `SESSION_DAYS` | Session lifetime in days (default 1) |
| `SESSION_REMEMBER_DAYS` | Remember-me lifetime (default 30) |
| `CLIENT_URL` | Comma-separated allow list of browser origins |

Additional settings: REFRESH_COOKIE_NAME, ACCESS_TOKEN_MINUTES, EMAIL_FROM and EMAIL_API_KEY (Resend-compatible HTTPS provider), optional EMAIL_PROVIDER_URL, TRUST_PROXY_HOPS=1 only behind one trusted proxy. Set AUTO_EXECUTE_DRAWS=true for automatic execution; verification and publication remain manual. Without a mail provider account verification and password recovery cannot be delivered to users.

Frontend (frontend/.env.local):

| Var | Purpose |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | Public API base used by the browser. Default `http://localhost:5010/api/v1` |
| `NEXT_PUBLIC_SITE_URL` | Browser origin used for SSR and links |
| `API_PROXY_TARGET` | Target of the `/api/*` rewrite in `next.config.ts` |

Never place secrets in `NEXT_PUBLIC_*`.

## Production shape

```
Browser  ─►  CDN / Reverse proxy (TLS)  ─►  Next.js (SSR)  ─►  Express (API + Socket.IO)  ─►  MongoDB
```

Suggested layout:

- Next.js runs as a Node.js server behind the reverse proxy.
- SSR can issue several API reads per page. By default these share the Next host's IP budget. In a private, single-proxy deployment, have the edge replace `X-Real-IP` for Next and `X-Forwarded-For` for Express with the actual client IP. Block direct external access to both upstreams. Only then set `TRUST_EDGE_CLIENT_IP=1` on Next and `TRUST_PROXY_HOPS=1` on Express so SSR requests use the same client IP as browser requests. Verify the observed address and limits in staging. For a different network topology, configure an appropriate trusted proxy policy first.
- Route /api/v1 and /socket.io (including WebSocket upgrade) to Express. Use NEXT_PUBLIC_API_URL=/api/v1 with API_PROXY_TARGET pointing to the internal API origin. Configure public variables before building. Use a MongoDB replica set and verify required indexes before taking traffic.
- Run npm run build at the root and start each process with npm start --prefix backend and npm start --prefix frontend. Set NODE_ENV=production explicitly for Express. Check /api/v1/health, TLS, login, a disposable demo draw, mail and socket delivery in staging before release. Roll back using the last compatible pair of builds and a tested database backup; never rewrite published records.

### Hardening checklist

- [ ] Generate a new `JWT_SECRET` and store it in a secrets manager.
- [ ] Restrict `CLIENT_URL` to the production domain(s).
- [ ] Enable HTTP Strict Transport Security on the reverse proxy.
- [ ] Enforce HTTPS redirects in the reverse proxy.
- [ ] Review the rate limit thresholds in `backend/src/middleware/rate-limit.ts` and verify per-client accounting under load.
- [ ] Add a log forwarder for `audit_logs`.
- [ ] Set up MongoDB point-in-time restore and test restores.
- [ ] Verify role assignments and disable all sample accounts.

### Scaling notes

- The draw engine is designed for a single executor per draw via its atomic
  lock. Multiple admin instances are safe.
- Socket.IO is stateless but requires sticky sessions at the proxy layer when
  scaling horizontally (or a Redis adapter).
- Rate limiter uses in-memory storage — replace with a shared Redis store when
  running more than one API instance.
