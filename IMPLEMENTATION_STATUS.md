# Implementation Status

The rule for this file: check a box only when there is verification evidence. "Browser" means checked in Cursor's Chromium against the dev servers (frontend :3000, API :5010) with an admin session. "E2E" means Playwright with system Chrome against a fresh production build, an in-process API and an in-memory MongoDB replica set. The original foundation evidence lives in [docs/implementation-checklist.md](docs/implementation-checklist.md).

_Last verified: 2026-12-22._

## Quality gates

- [x] `frontend`: `tsc --noEmit` clean, `eslint` clean, `next build` compiles every route listed below.
- [x] `backend`: `tsc --noEmit` clean, `eslint` clean.
- [x] Backend Vitest + Supertest: 74/74 tests in 10 files in standalone mode, and 74/74 with `DRAW_REPLICA=1` (replica set). This includes `finance.test.ts` (12 tests): decimal parsing, tier validation, floor allocation and remainder, financial lock, wallet separation, role restrictions, fee and bid reservations, no overbooking under concurrency, idempotent settlement, cancellation refunds, compensation-once, and aggregate-only sockets.
- [x] Playwright `e2e/casino.spec.ts` (2 tests, passed). The VIP table renders at 390 and 1440 px, with and without reduced motion: `data-testid="casino-table"` and `data-shape="vip"` are present, the renderer is `webgl` or `css`, the 8-of-12 seat note appears on phones, and nothing overflows. A member takes a seat through the full wizard (crypto wallets shown disabled, demo-credit claim, fee, bid, three acknowledgements), sees the reserved summary, leaves, and the ledger shows the grant plus "Joining fee returned" and "Bid returned".
- [x] Full Playwright suite: `E2E_CHANNEL=chrome npm run e2e` passed **16/16** on a fresh production build (6.9 min). It covers account, layout (360–1440 px on public/member/staff routes, including the builder), operations, public SSR, route matrix, staff and casino specs.

## Routes

All of these returned a page with its `<h1>` at 360 px with **zero horizontal overflow** and no error boundary (browser, iframe sweep).

| Area | Route | Status | Evidence / notes |
|---|---|---|---|
| Public | `/` | ✅ | Casino redesign: sticky header (wallet preview, notifications and profile menu when signed in; Login/Sign Up otherwise), 3D hero (felt table with gold rails, floating chips, rotating balls, orbital rings; CSS entrance), backend-driven table cards, how it works, separate-wallet section (member data when signed in), upcoming draws (countdown only for future schedules), published results, illustrative 30-winner distribution, trust features, 10-question FAQ, CMS notices, velvet CTA, new footer. Checked at 1920/1600/1440/1024/768/390 px with zero overflow, plus reduced motion |
| Public | `/how-it-works`, `/about`, `/contact`, `/faq`, `/terms`, `/privacy`, `/responsible-participation`, `/risk-disclosure` (new) | ✅ | Existing pages, restyled by the palette |
| Public | `/tables` | ✅ | Casino table cards (mini felt preview, entry/seats/winners, bidding note) |
| Public | `/tables/[slug]` | ✅ | Live 3D table (WebGL verified in browser; CSS fallback path covered in E2E), pool/payout cards, rules, participation panel |
| Public | `/draws` | ✅ | Fixed a crash on legacy draws stored without a seed commitment; now shows "Commitment pending" |
| Public | `/draws/[id]` | ✅ | Seed reveal and DrawAnimation for published results; final pool, distribution and settlement record for economy draws (component path; no published economy draw in dev data) |
| Public | `/winners` | ✅ | Existing |
| Member | `/dashboard`, `/dashboard/tables`, `/dashboard/my-tables`, `/dashboard/results`, `/dashboard/notifications`, `/dashboard/profile`, `/dashboard/security`, `/dashboard/settings`, `/dashboard/support` | ✅ | Overview adds a wallet card and recent transactions; results add "Demo prizes credited" |
| Member | `/dashboard/wallet`, `/dashboard/wallet/internal`, `/dashboard/wallet/crypto` | ✅ | Crypto deposit/withdraw buttons disabled, with a no-private-keys notice |
| Member | `/dashboard/transactions`, `/dashboard/bids` | ✅ | E2E verified ledger rows after join/leave |
| Admin | `/admin`, `/admin/users`, `/admin/content`, `/admin/notifications`, `/admin/security`, `/admin/audit-logs`, `/admin/settings`, `/admin/results` | ✅ | Existing |
| Admin | `/admin/tables`, `/admin/tables/[id]` | ✅ | Detail shows economy, lock badge, config versions, 3D preview and draws |
| Admin | `/admin/tables/create` | ✅ | Sections A–F, live payout examples, desktop/mobile preview, draft/publish with acknowledgement. Fixed a 360 px overflow in the builder grid |
| Admin | `/admin/participants`, `/admin/bids` | ✅ | New hubs linking to `/admin/tables/[id]/participants` and `/admin/tables/[id]/bids` |
| Admin | `/admin/draws`, `/admin/draws/[id]` | ✅ | Draw detail adds the demo-credit settlement panel and an idempotent "settle" action (admin/super admin) |
| Admin | `/admin/wallets` | ✅ | Browser: reconciliation balanced, per-asset net 0, policy flags all off except demo credits, crypto assets, super-admin allocate and simulated-transfer forms |
| Admin | `/admin/transactions`, `/admin/payouts`, `/admin/compliance` | ✅ | Render verified; compliance lists locked flags and the six unmet prerequisites |

## Workflows

- [x] **Wallet separation:** the internal and crypto ledgers are distinct, and conversion is disabled (finance tests; UI shows both separately).
- [x] **Join with fee and optional bid:** idempotent, reserves rather than spends (finance tests and E2E).
- [x] **Extra bid / leave and release:** release is E2E verified, bid limits are covered by finance tests. The extra-bid dialog has not been exercised in a browser.
- [x] **Financial lock and config versioning:** backend tests. The builder disables locked sections (code path; not browser-exercised on a locked table).
- [x] **Settlement:** capture, deduction, tiered floor allocation, rounding remainder and idempotency (backend tests). Runs automatically on publish.
- [x] **Cancellation refunds** (backend tests).
- [x] **Compensating reversal**, super admin only and once per entry (backend tests). The UI button has not been exercised in a browser.
- [x] **Realtime aggregates only** (backend test). The live table plaque shows the estimated pool from socket snapshots.
- [x] **Staff create, publish and draw for a free table** (`staff.spec.ts`, updated for the new builder labels and publish confirmation). Passed in the full suite.
- [x] **Saving a paid table draft** through the builder in a browser. The stored table matched the form: 10.00 fee, 10% deduction, 50/30/20 tiers, config version 1, unlocked. It redirected to the detail page, and the draft was then deleted.
- [ ] **Publishing a paid table** through the builder UI. Publishing is exercised for free tables (`staff.spec.ts`) and the paid economy path by backend tests, but not this exact combination in a browser.
- [ ] **Full prize flow in a browser** (economy table → draw → publish → DrawAnimation and the final payout cards on `/draws/[id]`). The components exist and typecheck; no economy draw was published in a browser session.

## Not done / out of scope by constraint

- **Locked by design:** real-money entry, deposits, withdrawals, payouts and crypto participation. Enabling any of them needs legal/licensing review, independent age verification, KYC/AML, an approved payment/custody provider, geo-enforcement and deposit/loss limits. None of these are in place.
- **No frontend unit tests:** frontend unit tests (Vitest for `lib/payout.ts`) are not set up. The client payout preview mirrors the backend math, which is tested server-side, and the UI labels it as an estimate.
- **Limited visual acceptance:** checks cover Chromium only. Safari/Firefox, real mobile devices and assistive technology are unverified. WebGL performance on low-end phones is unmeasured.
- **Dev overlay warning:** a hydration-attribute warning appears in the Next dev overlay in Cursor's browser. It comes from attributes the automation tool injects into the DOM, not from the app.
- **Superseded form kept:** the old `features/admin/create-table-form.tsx` is no longer used (the builder replaced it) but is kept to avoid removing working code.
