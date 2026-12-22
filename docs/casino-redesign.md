# Casino redesign: what changed

- Previous design: `backup/megadraw-current-design`
- New design: `feature/megadraw-casino-redesign`
- Screenshots: `docs/screenshots/casino-redesign/customer` and `/admin`

## Public homepage and member lobby

The site has two layouts. The server picks one from the session before it sends any HTML.

| Who | Layout | Start page |
| --- | --- | --- |
| Visitor | Website header and footer, Login and Sign Up | `/` |
| Member | Casino rail, top bar with balance, notifications and account menu, phone dock | `/lobby` |

| Address | Result |
| --- | --- |
| `/` | Homepage. Members are redirected to `/lobby` |
| `/login`, `/signup` | Forms. Members are redirected to `/lobby`, staff to `/admin` |
| `/register` | Forwards to `/signup` |
| `/lobby` | Casino lobby. Visitors are redirected to `/login?next=/lobby` |
| `/tables`, `/draws`, `/winners` | Open to everyone, in the visitor or member layout |
| `/draw-room` | Forwards to `/draws` |
| `/wallet` | Forwards to `/dashboard/wallet`, which needs a sign-in |
| `/logout` | Confirms, ends the session and returns to `/` |

The existing addresses stay the main ones because emails and notifications link to them. The seven sign-in journeys are tested in `e2e/journey.spec.ts`. With them the end-to-end suite has 20 tests, all passing.

The file lists below describe the first redesign step only.

## Kept as it was

- No files changed in `backend/` or `scripts/`. APIs, database schemas, authentication and draw logic are untouched.
- Every page route still exists at the same address.
- Pages read live backend data. Nothing on screen is a mock-up.
- Real-money play, crypto play, deposits and withdrawals stay disabled.

## Test results

| Check | Result |
| --- | --- |
| End-to-end suite, before the redesign | 16 of 16 passed |
| End-to-end suite, after the redesign (run twice) | 16 of 16 passed |
| Backend tests | 74 of 74 passed |
| Production build, typecheck, lint | Passed |

The end-to-end suite covers page widths of 360, 768, 1024 and 1440 px and reduced motion.

## New files (32)

- `frontend/public/art/rooms/crimson.webp`
- `frontend/public/art/rooms/emerald.webp`
- `frontend/public/art/rooms/gold.webp`
- `frontend/public/art/rooms/lobby.webp`
- `frontend/public/art/rooms/midnight.webp`
- `frontend/public/art/rooms/royal.webp`
- `frontend/public/art/rooms/stage-draw.webp`
- `frontend/public/art/rooms/vault.webp`
- `frontend/src/components/casino/draw-theatre.tsx`
- `frontend/src/components/casino/number-ball.tsx`
- `frontend/src/components/casino/seat-meter.tsx`
- `frontend/src/components/casino/table-poster.tsx`
- `frontend/src/components/desk/board.tsx`
- `frontend/src/components/desk/table-roster.tsx`
- `frontend/src/components/desk/table-tabs.tsx`
- `frontend/src/components/guide/faq-list.tsx`
- `frontend/src/components/guide/house-promises.tsx`
- `frontend/src/components/guide/how-to-play.tsx`
- `frontend/src/components/layout/app-footer.tsx`
- `frontend/src/components/layout/app-nav.ts`
- `frontend/src/components/layout/app-rail.tsx`
- `frontend/src/components/layout/mobile-dock.tsx`
- `frontend/src/components/layout/session.tsx`
- `frontend/src/components/layout/top-bar.tsx`
- `frontend/src/components/lobby/draw-board.tsx`
- `frontend/src/components/lobby/floor-feed.tsx`
- `frontend/src/components/lobby/floor-stage.tsx`
- `frontend/src/components/lobby/notices.tsx`
- `frontend/src/components/lobby/seat-strip.tsx`
- `frontend/src/components/lobby/winners-wall.tsx`
- `frontend/src/lib/request-time.ts`
- `frontend/src/lib/rooms.ts`

## Changed files (133)

- `frontend/package-lock.json`
- `frontend/package.json`
- `frontend/src/app/about/page.tsx`
- `frontend/src/app/account-locked/page.tsx`
- `frontend/src/app/admin/audit-logs/page.tsx`
- `frontend/src/app/admin/bids/page.tsx`
- `frontend/src/app/admin/compliance/page.tsx`
- `frontend/src/app/admin/draws/[id]/page.tsx`
- `frontend/src/app/admin/draws/page.tsx`
- `frontend/src/app/admin/notifications/page.tsx`
- `frontend/src/app/admin/page.tsx`
- `frontend/src/app/admin/participants/page.tsx`
- `frontend/src/app/admin/payouts/page.tsx`
- `frontend/src/app/admin/results/page.tsx`
- `frontend/src/app/admin/security/page.tsx`
- `frontend/src/app/admin/settings/page.tsx`
- `frontend/src/app/admin/support/page.tsx`
- `frontend/src/app/admin/tables/[id]/bids/page.tsx`
- `frontend/src/app/admin/tables/[id]/page.tsx`
- `frontend/src/app/admin/tables/[id]/participants/page.tsx`
- `frontend/src/app/admin/tables/create/page.tsx`
- `frontend/src/app/admin/tables/page.tsx`
- `frontend/src/app/admin/transactions/page.tsx`
- `frontend/src/app/admin/users/[id]/page.tsx`
- `frontend/src/app/admin/users/page.tsx`
- `frontend/src/app/admin/wallets/page.tsx`
- `frontend/src/app/contact/page.tsx`
- `frontend/src/app/dashboard/activity/page.tsx`
- `frontend/src/app/dashboard/bids/page.tsx`
- `frontend/src/app/dashboard/error.tsx`
- `frontend/src/app/dashboard/loading.tsx`
- `frontend/src/app/dashboard/my-tables/page.tsx`
- `frontend/src/app/dashboard/notifications/page.tsx`
- `frontend/src/app/dashboard/results/page.tsx`
- `frontend/src/app/dashboard/settings/page.tsx`
- `frontend/src/app/dashboard/support/page.tsx`
- `frontend/src/app/dashboard/tables/page.tsx`
- `frontend/src/app/dashboard/transactions/page.tsx`
- `frontend/src/app/dashboard/wallet/crypto/page.tsx`
- `frontend/src/app/dashboard/wallet/internal/page.tsx`
- `frontend/src/app/dashboard/wallet/page.tsx`
- `frontend/src/app/draws/[id]/page.tsx`
- `frontend/src/app/draws/page.tsx`
- `frontend/src/app/faq/page.tsx`
- `frontend/src/app/help/page.tsx`
- `frontend/src/app/how-it-works/page.tsx`
- `frontend/src/app/icon.svg`
- `frontend/src/app/layout.tsx`
- `frontend/src/app/loading.tsx`
- `frontend/src/app/login/page.tsx`
- `frontend/src/app/not-found.tsx`
- `frontend/src/app/page.tsx`
- `frontend/src/app/privacy/page.tsx`
- `frontend/src/app/responsible-gaming/page.tsx`
- `frontend/src/app/risk-disclosure/page.tsx`
- `frontend/src/app/signup/page.tsx`
- `frontend/src/app/tables/[slug]/page.tsx`
- `frontend/src/app/tables/page.tsx`
- `frontend/src/app/terms/page.tsx`
- `frontend/src/app/winners/page.tsx`
- `frontend/src/components/brand/logo.tsx`
- `frontend/src/components/casino/bid-panel.tsx`
- `frontend/src/components/casino/casino-player-seat.tsx`
- `frontend/src/components/casino/casino-table-3d.tsx`
- `frontend/src/components/casino/casino-table-fallback.tsx`
- `frontend/src/components/casino/casino-table-scene.tsx`
- `frontend/src/components/casino/digital-chip.tsx`
- `frontend/src/components/casino/draw-animation.tsx`
- `frontend/src/components/casino/finance-cards.tsx`
- `frontend/src/components/casino/notification-center.tsx`
- `frontend/src/components/casino/player-avatar.tsx`
- `frontend/src/components/casino/premium-modal.tsx`
- `frontend/src/components/casino/seats.ts`
- `frontend/src/components/casino/table-center-plaque.tsx`
- `frontend/src/components/casino/transaction-table.tsx`
- `frontend/src/components/content/page-intro.tsx`
- `frontend/src/components/content/system-state.tsx`
- `frontend/src/components/layout/dashboard-shell.tsx`
- `frontend/src/components/layout/sidebar-nav.tsx`
- `frontend/src/components/layout/site-shell.tsx`
- `frontend/src/components/tables/table-card.tsx`
- `frontend/src/components/ui/badge.tsx`
- `frontend/src/components/ui/button.tsx`
- `frontend/src/components/ui/countdown.tsx`
- `frontend/src/components/ui/dialog.tsx`
- `frontend/src/components/ui/empty-state.tsx`
- `frontend/src/components/ui/field.tsx`
- `frontend/src/components/ui/section-header.tsx`
- `frontend/src/components/ui/stat-card.tsx`
- `frontend/src/features/admin/activity-chart.tsx`
- `frontend/src/features/admin/audit-events.tsx`
- `frontend/src/features/admin/broadcast-form.tsx`
- `frontend/src/features/admin/content-editor.tsx`
- `frontend/src/features/admin/draw-actions.tsx`
- `frontend/src/features/admin/finance-actions.tsx`
- `frontend/src/features/admin/overview-activity.tsx`
- `frontend/src/features/admin/pagination.tsx`
- `frontend/src/features/admin/settings-form.tsx`
- `frontend/src/features/admin/table-actions.tsx`
- `frontend/src/features/admin/table-builder.tsx`
- `frontend/src/features/admin/table-hub.tsx`
- `frontend/src/features/admin/user-admin-actions.tsx`
- `frontend/src/features/auth/auth-shell.tsx`
- `frontend/src/features/auth/forgot-form.tsx`
- `frontend/src/features/auth/form-status.tsx`
- `frontend/src/features/auth/login-form.tsx`
- `frontend/src/features/auth/logout-confirm.tsx`
- `frontend/src/features/auth/reset-form.tsx`
- `frontend/src/features/auth/signup-form.tsx`
- `frontend/src/features/dashboard/claim-credits-button.tsx`
- `frontend/src/features/dashboard/dashboard-view.tsx`
- `frontend/src/features/dashboard/history-nav.tsx`
- `frontend/src/features/dashboard/member-avatar.tsx`
- `frontend/src/features/dashboard/member-lists.tsx`
- `frontend/src/features/dashboard/notifications-panel.tsx`
- `frontend/src/features/dashboard/profile-form.tsx`
- `frontend/src/features/dashboard/profile-photo.tsx`
- `frontend/src/features/dashboard/security-panel.tsx`
- `frontend/src/features/dashboard/settings-forms.tsx`
- `frontend/src/features/dashboard/wallet-tabs.tsx`
- `frontend/src/features/draws/draw-stage.tsx`
- `frontend/src/features/draws/verification-report.tsx`
- `frontend/src/features/support/guest-contact.tsx`
- `frontend/src/features/support/ticket-form.tsx`
- `frontend/src/features/support/ticket-inbox.tsx`
- `frontend/src/features/support/ticket-meta.tsx`
- `frontend/src/features/support/ticket-thread.tsx`
- `frontend/src/features/tables/join-table-button.tsx`
- `frontend/src/features/tables/live-participants.tsx`
- `frontend/src/features/tables/participation-flow.tsx`
- `frontend/src/features/tables/table-filters.tsx`
- `frontend/src/lib/site.ts`
- `frontend/src/styles/globals.css`

## Removed files (38)

- `frontend/public/art/emerald.svg`
- `frontend/public/art/gold.svg`
- `frontend/public/art/orbit.svg`
- `frontend/public/art/slate.svg`
- `frontend/public/art/violet.svg`
- `frontend/src/components/casino/casino-table-card.tsx`
- `frontend/src/components/casino/draw-result-card.tsx`
- `frontend/src/components/casino/index.ts`
- `frontend/src/components/hero/FloatingChips.tsx`
- `frontend/src/components/hero/FloatingParticles.tsx`
- `frontend/src/components/hero/LotteryBall.tsx`
- `frontend/src/components/hero/LotteryBallScene.tsx`
- `frontend/src/components/hero/OrbitalRings.tsx`
- `frontend/src/components/hero/RotatingPlatform.tsx`
- `frontend/src/components/hero/lottery-hero.tsx`
- `frontend/src/components/home/cta-band.tsx`
- `frontend/src/components/home/faq.tsx`
- `frontend/src/components/home/featured-tables.tsx`
- `frontend/src/components/home/hero-entrance.tsx`
- `frontend/src/components/home/hero.tsx`
- `frontend/src/components/home/how-it-works.tsx`
- `frontend/src/components/home/notices.tsx`
- `frontend/src/components/home/quick-answers.tsx`
- `frontend/src/components/home/recent-results.tsx`
- `frontend/src/components/home/section-heading.tsx`
- `frontend/src/components/home/trust-features.tsx`
- `frontend/src/components/home/upcoming-draws-strip.tsx`
- `frontend/src/components/home/wallet-section.tsx`
- `frontend/src/components/home/winner-distribution.tsx`
- `frontend/src/components/layout/ambient-background.tsx`
- `frontend/src/components/layout/auth-status.tsx`
- `frontend/src/components/layout/nav-links.tsx`
- `frontend/src/components/layout/site-footer.tsx`
- `frontend/src/components/layout/site-header.tsx`
- `frontend/src/components/ui/loading-skeleton.tsx`
- `frontend/src/components/ui/progress-bar.tsx`
- `frontend/src/components/ui/reveal.tsx`
- `frontend/src/features/admin/create-table-form.tsx`
