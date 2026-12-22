# Security and Compliance

This file covers platform-level controls and the financial safeguards. Auth details (hashing, sessions, CSRF, rate limits, lockout) are in [docs/security.md](docs/security.md) and [docs/authentication.md](docs/authentication.md).

## Money is locked

- `lockedMoneyFlags` (`allowPaidEntry`, `allowDeposits`, `allowWithdrawals`, `allowPayouts`) are code constants. They are **not** editable in `/admin/settings`, and `/admin/compliance` shows them read-only.
- The internal wallet holds **demo credits with no monetary value**. Daily grants are on in development and off in production unless `DEMO_CREDITS_ENABLED=true`, and a balance ceiling applies.
- Crypto wallets only display supported assets and balances. Deposits, withdrawals and crypto participation are disabled. The only way to create a crypto ledger entry is `simulate-deposit`: super admin, non-production, flagged `simulated`, and reversible through a compensating entry.
- **Prerequisites before any money feature:** jurisdiction-specific legal/licensing review, independent age verification, KYC/AML, an approved payment/custody provider, geo-location enforcement, and deposit/loss limits. All are listed as *not done* on `/admin/compliance`. Crypto participation gets no exemption.
- No private keys, seed phrases or custodial secrets are stored or accepted anywhere in the application.

## Ledger integrity

- Double-entry postings, idempotency keys on every financial mutation, and guarded balance updates that can never go negative unless the account allows it.
- Committed entries are immutable. Corrections are `COMPENSATION` transactions, at most one per original (unique index). Reversal is super-admin only and restricted to grants, allocations and simulated deposits. Stake reservations unwind through their own release flows.
- The reconciliation report compares cached balances with posting sums and shows each asset's net position on `/admin/wallets`.
- Internal and crypto ledgers are separate. No conversion path exists.

## Draw fairness and payouts

- Winners are chosen only on the server (commit-reveal CSPRNG over a frozen roster). The frontend renders published results and never selects or reorders them.
- Publication requires verification. Published results are immutable; cancellation is audited and refunds every reservation.
- Bids add to the pool and have no effect on selection (`finance.test.ts`, `draw-engine.test.ts`).
- Payout rules are versioned and freeze at the financial lock. Settlement uses the frozen version, is idempotent, floors shares and reports the remainder.
- Any UI amount computed before settlement is labelled **Estimate** and is never shown as a finalized payout.

## Privacy

- Public seats show seat number, a display initial and avatar colour only. Winners show initials.
- Socket payloads are re-read aggregate snapshots. Balances, ledger entries and per-player stakes are never broadcast (`finance.test.ts` › *broadcasts only aggregate table data*).
- Member endpoints return only the caller's own postings. Staff bid lists show member IDs only to admin and super admin.
- Admin responses are `Cache-Control: private, no-store`.

## Role matrix

| Capability | Super Admin | Admin | Moderator | Support |
|---|:-:|:-:|:-:|:-:|
| View tables, draws, results, bids, config versions | ✓ | ✓ | ✓ | |
| Create/edit/open/close/cancel tables; execute/verify/publish draws; settle | ✓ | ✓ | | |
| Users, participants, audit log, security overview, broadcasts | ✓ | ✓ | | |
| Wallets, ledger, payouts, compliance (read) | ✓ | ✓ | | |
| Allocate demo credits, reverse transactions, simulate crypto transfers | ✓ | | | |
| Platform settings | ✓ | | | |
| Support ticket queue | ✓ | ✓ | | ✓ |

The backend enforces this with `requireOperations`, `requireWriteAdmin`, `requireUserManager` and `requireSuperAdmin`. On the frontend, `canVisitAdmin()` hides and redirects routes, but it is a convenience; the backend is the authority.

## Reporting

Report suspected vulnerabilities privately to the platform operator. Do not test against production accounts.
