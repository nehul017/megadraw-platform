# Database Schema

The database is MongoDB through Mongoose 9. Multi-document financial writes use transactions when a replica set is available. On a standalone server the ledger falls back to its pending-journal protocol, with recovery handled by `recoverInterruptedJournals`. The auth, table, draw, content and support collections are described in detail in [docs/database-schema.md](docs/database-schema.md). This file covers the whole model list and the economy collections.

Money conventions:
- **Storage:** amounts are `Decimal128` holding **integer minor units**, never floats. Internal credits use 2 decimals; crypto accounts use each asset's own decimals.
- **Percentages:** stored as basis points (10 000 = 100%).
- **Immutability:** fields marked immutable in the model cannot be changed after insert.

## Collections

| Model | Purpose |
|---|---|
| `User`, `Session`, `EmailVerificationToken`, password-reset tokens | Accounts, roles (`user`, `support`, `moderator`, `admin`, `super_admin`) and sessions |
| `Table` | Table configuration, schedule, presentation (`category, shape, theme, imageUrl`), `eligibility`, `minParticipants`, `economy`, `configVersion`, `financialLockedAt` |
| `TableConfigVersion` | Immutable snapshot per configuration change `{ tableId, version, changedBy, changedFields, financialLocked, snapshot }`, unique `(tableId, version)` |
| `Participant` | Seat `{ tableId, userId, status, joinedAt, joiningFee, joiningFeeTxId, bidCount, entrySequence }`, unique `(tableId, userId)`. Seat number = rank by `(joinedAt, _id)` among active participants |
| `Bid` | `{ reference, tableId, userId, participantId, entrySequence, sequence, amount, currency, status: reserved/captured/released, idempotencyKey (unique), reserveTxId, settledTxId }` |
| `Draw`, `DrawResult` | Commit-reveal draw, frozen roster snapshot, published placements |
| `Settlement` | One per draw (unique `drawId`): `kind: prize/refund`, `status`, `grossPool, deduction, deductionBps, distributable, allocated, roundingRemainder`, entry counts, `verificationHash`, `configVersion` |
| `PrizeAllocation` | Per winner: tier range/bps, `shareBps`, `amount`, `status: calculated/credited_demo`, `ledgerTxId`, `verificationRef`. Unique `(drawId, winnerNumber)` |
| `WalletAccount` | `{ accountNumber, kind: internal/crypto, asset, decimals, ownerType: user/system, userId, purpose, available, reserved, allowNegative, status, pending[], simulated }`. Unique `(userId, kind, asset)` for users and `(asset, purpose)` for system accounts |
| `LedgerTransaction` | Append-only journal (see below) |
| `CryptoAsset` | Supported asset metadata `{ key "SYMBOL:network", symbol, name, network, decimals, provider, requiredConfirmations, displayEnabled }`. No keys or addresses with secrets |
| `CryptoTransaction` | Provider transfer record, unique `(provider, providerReference)`, `direction, confirmations, status, simulated` |
| `Notification`, `MemberPreference`, `Announcement`, `SupportTicket`, `AuditLog`, `PlatformSettings` | Messaging, content, support, audit trail and settings |

## Ledger

```
LedgerTransaction {
  reference        unique, immutable
  idempotencyKey   unique, immutable   ← retries return the original transaction
  type             DEMO_CREDIT_GRANT | ADMIN_CREDIT_ALLOCATION | JOIN_FEE_RESERVE | JOIN_FEE_RELEASE | JOIN_FEE_CAPTURE |
                   BID_RESERVE | BID_RELEASE | BID_CAPTURE | PLATFORM_DEDUCTION | PRIZE_ALLOCATION | ROUNDING_REMAINDER |
                   POOL_REFUND | CRYPTO_DEPOSIT_SIMULATED | COMPENSATION
  kind             internal | crypto     (one kind per transaction, never mixed)
  asset, decimals
  postings[]       { accountId, bucket: available|reserved, amount (signed) }   immutable; sum per asset = 0
  amount           absolute movement, immutable
  state            pending → committed | failed
  userIds[], tableId, drawId, participantId, bidId, reversalOf, memo, createdBy, simulated, committedAt
}
```

- **Indexes:** `(userIds, createdAt)`, `(state, createdAt)`, `(tableId, type)`, `(postings.accountId, state)`, and a unique partial index on `reversalOf`, so each transaction can be compensated at most once.
- **Balance rule:** `WalletAccount.available` and `reserved` are caches. They must equal the sum of committed postings per bucket; `reconcile()` checks this per account and checks that each asset nets to zero.
- **No edits:** updates to committed postings are rejected. Corrections create a `COMPENSATION` transaction with `reversalOf`.

## Table economy subdocument

```
economy {
  currency      "DEMO_CREDIT"
  joiningFee    Decimal128 minor units
  bidding       { enabled, minBid, maxBid, defaultBid, increment, maxBidsPerUser (1–50), deadline }
  payout        { deductionBps (0–3000), deductionLabel, tiers[{ fromRank, toRank, bps, label }] }   tiers cover 1..winnerCount, total 10 000
  winnerSelection "uniform_csprng"; tiePolicy "unique_positions"; publication "manual_after_verification"
}
```
