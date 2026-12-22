# MegaDraw: Project Master Specification

MegaDraw is a premium, casino-styled draw platform. Members take seats at tables, a server-side engine selects winners with a committed random seed, and results are published only after independent verification. This file is the single source of truth for scope. Delivery status lives in [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md).

## Non-negotiable constraints

These apply to every feature, including future ones.

1. **Money stays locked.** Real-money wagering, paid participation, cryptocurrency wagering, deposits, withdrawals and monetary payouts are disabled until jurisdiction-specific legal authorization and approved payment/custody providers are verified. The locked flags live in code (`lockedMoneyFlags`) and cannot be switched on from the admin UI.
2. **Crypto is not an exemption.** Crypto-based participation is treated as regulated gambling/financial activity. It stays disabled with the same prerequisites.
3. **Two wallets, two ledgers.** The internal-credit wallet and the crypto wallet never share balances or accounting records. Conversion between them is disabled by default.
4. **No keys.** Private keys and seed phrases are never stored by the application.
5. **Append-only ledger.** Historical entries are never modified. Corrections use compensating transactions.
6. **Server-only winners.** The frontend never chooses winners. Completed results cannot be secretly changed. Every published draw is replayable from its revealed seed.
7. **Frozen financial rules.** A published payout configuration is never silently altered. It freezes once registration starts or anyone joins, and every change before that is versioned.
8. **Estimates are labelled.** Pool and payout estimates are never presented as finalized payouts.
9. **Private data stays private.** Realtime events carry aggregates only. No balances, transactions or player identities are broadcast. Public seats show a seat number and an initial.
10. **No fabrication.** No fake production wallet transactions, hardcoded draw results or invented payment confirmations. Existing working functionality is never removed.

## Product scope

### Visual system
- **Palette:** background `#080A10`, surface `#111722`, elevated `#192335`, casino green `#087C54`, emerald `#18D69A`, gold `#D9B46A`, purple `#8555EF`, cyan `#27D8DC`, text `#F8FAFC`, secondary text `#94A3B8`.
- **Casino tables:** circle, oval, poker, VIP and themed shapes with felt, a gold rail and a wood rim. They include seats, a centre plaque, orbiting draw balls, chip stacks, particles and winner effects.
- **Rendering:** desktop and compact mobile variants, a CSS fallback when WebGL is unavailable, and reduced-motion support.
- **Reusable components:** CasinoTable3D, CasinoTableCard, CasinoPlayerSeat, PlayerAvatar, DigitalChip, WalletBalanceCard, BidPanel, JoiningFeeCard, PrizePoolCard, WinnerDistribution, DrawAnimation, DrawResultCard, TransactionTable, CountdownTimer, NotificationCenter, PremiumModal, ConfirmationDialog, LoadingSkeleton, EmptyState.

### Table economy (demo credits)
- Joining fee, optional bidding (min/max/default/increment, max bids per player, deadline), and minimum players.
- Payout tiers by rank range in basis points totalling 100%, plus an optional platform deduction (max 30%).
- Bids only grow the shared pool. They never change odds; every eligible seat has an equal chance.
- Stakes are *reserved* on join or bid. On settlement they are *captured* into the pool, or *released* on leave or cancellation.
- Settlement floors each share, reports the rounding remainder and never over-allocates.

### Routes
- **Public:** `/`, `/how-it-works`, `/tables`, `/tables/[slug]`, `/draws`, `/draws/[id]`, `/winners`, `/about`, `/contact`, `/faq`, `/terms`, `/privacy`, `/responsible-participation`.
- **Member:** `/dashboard`, `/dashboard/tables`, `/dashboard/my-tables`, `/dashboard/wallet`, `/dashboard/wallet/internal`, `/dashboard/wallet/crypto`, `/dashboard/transactions`, `/dashboard/bids`, `/dashboard/results`, `/dashboard/notifications`, `/dashboard/profile`, `/dashboard/security`, `/dashboard/settings`, `/dashboard/support`.
- **Admin:** `/admin`, `/admin/tables`, `/admin/tables/create`, `/admin/tables/[id]`, `/admin/participants`, `/admin/bids`, `/admin/draws`, `/admin/draws/[id]`, `/admin/results`, `/admin/users`, `/admin/wallets`, `/admin/transactions`, `/admin/payouts`, `/admin/content`, `/admin/notifications`, `/admin/security`, `/admin/compliance`, `/admin/audit-logs`, `/admin/settings`.
- **Roles:** Super Admin, Admin, Moderator and Support. The role matrix is in [SECURITY.md](SECURITY.md).

### Admin table builder (`/admin/tables/create`)
The builder has six sections:
- **A. Basics:** name, category, shape, theme, image and visibility.
- **B. Participation and fee:** seats, minimum players, joining fee, schedule and eligibility.
- **C. Bidding:** bid rules and deadline.
- **D. Winners:** winner count. Selection method and tie policy are fixed and read-only.
- **E. Payout tiers:** tiers with validation and live examples (half full, full, full with bids, custom pool).
- **F. Preview:** desktop 3D preview and a mobile preview.

It supports *Save draft* and *Publish*, with an acknowledgement before publishing.

### Participation flow
The member moves through Table review, Wallet choice (internal only; crypto is shown disabled with the reason), Joining fee, optional Bid, and Confirmation with acknowledgements. The submit is idempotent and reuses the same key across retries.

### Engines
- **Draw engine** (backend only): commit-reveal seed, frozen roster snapshot, verification and publication. See [docs/draw-engine.md](docs/draw-engine.md).
- **Prize allocation service:** separate from the draw engine. It reads the published result and the frozen configuration version.

### Quality
Vitest + Supertest for the backend, Playwright for end-to-end and responsive casino-table rendering, plus lint, typecheck and production build.
