# MegaDraw

MegaDraw is a premium, table-based, draw-oriented platform. Each table has a
server-configured capacity and winner count. When the draw window closes, a
cryptographic draw engine selects winners deterministically from a sealed seed
and the frozen participant list, producing a publicly verifiable report.

The Next.js frontend and Express/Socket.IO API run as separate processes. Only the API connects to MongoDB.

> **Demo boundary.** Real-money participation, deposits, withdrawals, and
> payouts are **disabled** by code-level locked flags. Nothing in this
> repo represents demo balances as real money. All financial features are
> gated behind feature flags that default to `false` and must stay off until
> legal/licensing/age/jurisdiction requirements are approved.

---

## Application structure

### Platform

- Monorepo wiring, root scripts, shared tooling, `.env.example`s.
- Design system: a dark casino theme with background `#080A10`, surfaces
  `#111722`/`#192335`, felt `#087C54`, emerald `#18D69A`, gold `#D9B46A`,
  purple `#8555EF`, cyan `#27D8DC` and text `#F8FAFC`/`#94A3B8`. It adds casino
  materials (`felt`, `gold-rail`, `wood-rim`, `casino-panel`), a `type-*` scale and utility classes (`card-elevated`, `glass-panel`, `hero-glow`,
  `aurora`, `gradient-text`, `shimmer`, `float-slow`, etc.), motion-reduced
  variants, and scrollbar styling.

### Frontend (Next.js 16 App Router, React 19, Tailwind v4)

- `/` public homepage for visitors: featured tables, how it works, upcoming draws,
  recent winners and questions. Signed-in members are redirected to `/lobby`.
- `/lobby` casino lobby, members only.
- `/register`, `/draw-room` and `/wallet` forward to `/signup`, `/draws` and `/dashboard/wallet`.
- `/tables` — paginated list with search/filter/sort, status badges and countdowns.
- `/tables/[slug]` — table detail with live occupancy via Socket.IO, countdown,
  participant preview avatars, latest draw card, recent draws list, join CTA.
- `/draws` — upcoming + published history.
- `/draws/[id]` — commitment / reveal display, winners list, inline
  verification report rerun.
- `/login`, `/signup`, `/forgot-password`, `/reset-password`,
  `/verify-email`, `/how-it-works`, `/about`, `/contact`, `/faq`, `/terms`,
  `/privacy`, `/responsible-participation`.
- `/dashboard` + subpages (`overview`, `tables`, `my-tables`, `results`,
  `notifications`, `profile`, `security`, `support`). Activity and preferences have dedicated pages.
- `/admin` + subpages (`overview`, `users` + detail, `tables` + create + detail,
  `draws` + detail, `results`, `notifications`, `audit-logs`, `settings`, `support`, `content`, `security`).
- Primitives: `StatCard`, `EmptyState`, `SectionHeader`, `Countdown`,
  `ProgressBar` (shimmer), `Button` (gold/violet/outline/xs), `Badge` (pulse),
  `Field` (`TextInput`, `TextArea`, `SelectInput`).
- `DashboardShell` layout component used by both dashboard and admin, with
  sidebar nav and header.
- `useTableSocket` and `useUserSocket` hooks for realtime updates.

### Backend (Express 5, TypeScript, Mongoose)

- Auth: Argon2id passwords, JWT access tokens in HTTP-only cookies, server-side
  session store with revocation, double-submit CSRF, email-or-username login,
  password change, forgot/reset, email verification, resend verification.
- Member endpoints under `/me`: dashboard, participation, results, activity,
  sessions, profile PATCH, password PATCH, notifications read/unread.
- Admin endpoints under `/admin`: dashboard, tables CRUD + open/close + detail,
  draws list/execute/publish/cancel/verify, users list/detail/update,
  audit log, broadcast notifications, platform settings.
- `PlatformSettings` singleton feature-flag model.
- `AuditLog` append-only model wired through every sensitive action.
- `Draw`, `DrawResult`, `Participant`, `Notification` models.
- **Draw engine** (`services/draw-engine.service.ts`) — commit-reveal with
  SHA-256 commitments, HMAC-SHA-256 CSPRNG stream, Fisher–Yates with rejection
  sampling, atomic status lock for idempotency, immutable published results,
  self-verifying endpoint.
- Socket.IO server sharing the HTTP server, with `table:{id}`, `user:{id}`,
  `draw:{id}` rooms. Participant join/leave events emit live.
- Request sanitiser, Helmet, CORS allow list, rate limiting, 64 KB body cap.
- Empty development databases can receive free sample tables with actual memberships and scheduled draws. No administrator or published outcome is seeded.

### Casino experience and demo-credit economy

- `components/casino/`: an R3F casino table (circle, oval, poker, VIP and themed shapes) with felt, a gold rail and a wood rim. It has seats, a centre plaque, draw balls, chips and particles. A CSS fallback renders when WebGL is unavailable, and reduced-motion and compact mobile layouts are built in. The folder also holds the wallet, fee, pool, payout, bid, modal, transaction and notification components.
- Members get two separate wallets. The internal-credit wallet holds demo credits. The crypto wallet is display-only, and deposits, withdrawals and participation through it are disabled.
- Every balance change is recorded in a double-entry ledger with idempotency keys and compensating reversals.
- Tables can charge a joining fee, accept optional bids and pay out by tier.
  - Bids grow the pool and never change odds.
  - A settlement service, separate from the draw engine, captures the reserved stakes, applies the deduction and credits the demo prizes.
- Admins get a six-section table builder with live payout examples, plus wallet, ledger, payout, compliance, participant and bid consoles.

Start with [PROJECT_MASTER_SPEC.md](PROJECT_MASTER_SPEC.md) and [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md). Then read [ARCHITECTURE.md](ARCHITECTURE.md), [API_DOCUMENTATION.md](API_DOCUMENTATION.md), [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md) and [SECURITY.md](SECURITY.md).

### Verification

Use `npm test`, `npm run lint`, `npm run typecheck`, `npm run build` and `npm run e2e` after setup. Set `E2E_CHANNEL=chrome` to use the system Chrome when Playwright's bundled browser is not installed.
[IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md) is the current checklist. [docs/implementation-checklist.md](docs/implementation-checklist.md) keeps the original foundation evidence.

### Documentation

- [`docs/architecture.md`](docs/architecture.md)
- [`docs/authentication.md`](docs/authentication.md)
- [`docs/testing.md`](docs/testing.md)
- [`docs/draw-engine.md`](docs/draw-engine.md)
- [`docs/database-schema.md`](docs/database-schema.md)
- [`docs/api-documentation.md`](docs/api-documentation.md)
- [`docs/security.md`](docs/security.md)
- [`docs/deployment.md`](docs/deployment.md)

---

## First run

Use the [deployment guide](docs/deployment.md) for environment variables and first administrator setup. There is no preset staff password. Existing installations must retire the legacy seeded administrator. See [authentication](docs/authentication.md) for the session lifecycle.

## Folder structure

```
fullstack-app/
├── backend/
│   ├── src/
│   │   ├── config/           env, database
│   │   ├── controllers/      auth, tables, me, admin, draws, winners, stats
│   │   ├── middleware/       authenticate, authorize, csrf, rate-limit, sanitize
│   │   ├── models/           user, session, table, participant, draw, draw-result,
│   │   │                     notification, audit-log, platform-settings
│   │   ├── routes/           v1/ auth, tables, me, admin, draws, winners, stats, health
│   │   ├── services/         auth, table, admin, draw-engine, audit, seed, token
│   │   ├── sockets/          Socket.IO server + emit helpers
│   │   ├── utils/            crypto, cookies, app-error, async-handler
│   │   ├── validators/       Zod schemas
│   │   ├── __tests__/        isolated API and unit tests
│   │   └── server.ts
│   ├── vitest.config.ts
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── app/              App Router pages (/, /tables, /draws, /dashboard, /admin, auth, legal)
│   │   ├── components/       ui/ (primitives), home/, tables/, layout/, auth/
│   │   ├── features/         admin/, dashboard/, auth/, tables/, draws/ (client components)
│   │   ├── hooks/            useTableSocket, useUserSocket
│   │   ├── lib/              cn, format, csrf helpers
│   │   ├── services/         api client wrappers (auth, me, tables, admin)
│   │   ├── styles/           globals.css design tokens + utility classes
│   │   └── types/            typed API contracts
│   └── .env.example
├── docs/                     architecture, draw-engine, DB schema, API, security, deployment
├── package.json              root scripts (dev / dev:* / typecheck / lint / format)
└── README.md
```

---

## Run commands

```sh
# from repo root
npm install              # installs root, frontend, and backend
npm run dev              # starts both processes
npm run dev:frontend     # just Next.js on :3000
npm run dev:backend      # just Express + Socket.IO on :5010
npm run typecheck        # tsc --noEmit in both

# backend only
cd backend
npm run dev
npm run test             # vitest run
npm run test:watch
npm run typecheck

# frontend only
cd frontend
npm run dev
npm run build
npm run typecheck
```

---

## Environment variables

See [`docs/deployment.md`](docs/deployment.md) for the full table.

Quick reference:

**Backend** — `MONGODB_URI`, `JWT_SECRET`, `PORT`, `CLIENT_URL`,
`COOKIE_NAME`, `CSRF_COOKIE_NAME`, `SESSION_DAYS`, `SESSION_REMEMBER_DAYS`,
`NODE_ENV`.

**Frontend** — `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SITE_URL`, `API_PROXY_TARGET`.

Secrets must **never** be prefixed with `NEXT_PUBLIC_`.

---

## Deployment

Documented in [`docs/deployment.md`](docs/deployment.md). Summary:

1. Next.js runs as a Node server behind a reverse proxy with TLS.
2. Express + Socket.IO runs as a sibling service (needs sticky sessions when
   scaling horizontally).
3. MongoDB is a managed instance with daily backups.
4. No paid cloud resources are provisioned automatically — the repo does not
   contain IaC for AWS/GCP/Azure. A hardening checklist is included.

---

## Security summary

Full write-up in [`docs/security.md`](docs/security.md).

- Passwords: Argon2id, `select: false` fields, never returned.
- Sessions: server-side JTI store with revocation.
- CSRF: double-submit + origin allow list.
- Helmet, strict CORS, body cap, request sanitiser.
- Rate limiting on general + auth routes.
- Audit log is append-only and written on every sensitive action.
- Admin APIs separated behind `requireAdmin`/`requireWriteAdmin`.
- Draw engine never accepts client-supplied winners; published results are
  immutable; cancellation is a separate auditable action.
- Financial feature flags default to `false`.

---

## Remaining compliance / Phase 2 items

Before enabling paid play or prize payouts:

- [ ] Licensing & jurisdiction legal review in each target market.
- [ ] Age-verification provider integration.
- [ ] KYC + AML provider integration.
- [ ] Payments rails (deposits, withdrawals, refunds).
- [ ] Multi-factor authentication (passkey / TOTP).
- [ ] Public randomness beacon (drand / NIST) for seed sourcing.
- [ ] Geo-fencing on sign-up and participation.
- [ ] Financial safeguards such as deposit limits. The demo already supports participation breaks.
- [ ] Public audit report + SOC 2 readiness.
- [ ] Shared Redis / rate limit store, Socket.IO adapter for multi-instance.
- [ ] Observability stack (metrics, log shipping, tracing).

---

## Demo boundary (recap)

- Deposits, withdrawals, prize payouts, and real-money wagering are **disabled**.
- Sample tables and sample participation are labelled `isSample: true` and do
  not represent real money or payouts.
- The admin feature-flag UI surfaces the money flags but keeps them off by
  design. No financial provider is connected.
