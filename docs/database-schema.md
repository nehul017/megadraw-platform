# Database schema

MongoDB via Mongoose. Field names reflect the model files in
`backend/src/models/`.

## `users`

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId | |
| `fullName` | string | Required |
| `username` | string | Unique sparse index, optional |
| `email` | string | Lowercased, unique index |
| `mobileNumber` | string | Required |
| `passwordHash` | string | Argon2id, `select: false` |
| `role` | enum | `user | support | moderator | admin | super_admin` |
| `emailVerified` | boolean | |
| `isActive` | boolean | |
| `suspendedAt`, `suspensionReason` | | Set when an admin suspends |
| `avatarColor` | enum | `emerald | violet | gold | slate | sky` |
| `notificationPreferences` | subdoc | `{ email, inApp }` |
| `jurisdiction`, `ageConfirmed` | | Self-attestation, confirmedMinAge and jurisdiction policy, not identity checks |
| `lastLoginAt`, `lastLoginIp` | | |
| `createdAt`, `updatedAt` | | Auto timestamps |

**Indexes**: `email` (unique), `username` (unique sparse).

## `sessions`

Server-side record of JWT access tokens.

| Field | Type | Notes |
| --- | --- | --- |
| `userId` | ObjectId | ref `users` |
| `jti` | string | unique |
| `userAgent`, `ip` | string | |
| `rememberMe` | boolean | |
| `revokedAt` | Date \| null | Soft delete on logout |
| `expiresAt` | Date | |

Refresh credentials are stored as a unique sparse digest (refreshTokenHash); lastRefreshedAt tracks rotation.

**Indexes**: `jti` (unique), `userId`, TTL on `expiresAt`.

## `tables`

| Field | Type | Notes |
| --- | --- | --- |
| `name`, `slug`, `summary`, `description` | string | `slug` unique |
| `bannerAccent` | enum | `emerald | violet | gold | slate` |
| `maxParticipants`, `winnerCount`, `currentParticipants` | number | |
| `status` | enum | `draft | upcoming | open | almost_full | full | closed | drawing | completed | cancelled` |
| `registrationOpen` | boolean | |
| `visibility` | enum | `public | unlisted` |
| `participationMode` | enum | `free | paid` (paid rejected) |
| `registrationOpensAt`, `registrationClosesAt`, `drawScheduledAt`, `cancelledAt` | Date | |
| `isSample` | boolean | |

The selected illustration is the banner accent. `featured` controls homepage priority. `rules` is plain text and cannot be changed while seats are held. `createdBy` references the staff user. Registration dates and draw time use UTC. A closed table with a scheduled draw is awaiting execution. `drawing` is the table state while the draw is processing.

**Indexes**: `slug` (unique), `status`, `drawScheduledAt`.

## `participants`

| Field | Type | Notes |
| --- | --- | --- |
| `tableId` | ObjectId | ref `tables` |
| `userId` | ObjectId | ref `users` |
| `status` | enum | `active | withdrawn` |
| `joinedAt` | Date | |

`withdrawnAt` records the last release until re-entry. Voluntary withdrawals and administrator releases of suspended seats use distinct audit actions. **Indexes**: `{ tableId, userId }` unique, `{ userId, status }`, `{ tableId, status, joinedAt, _id }`.

## `draws`

| Field | Type | Notes |
| --- | --- | --- |
| `tableId` | ObjectId | |
| `identifier` | string | Human-facing e.g. `DRAW-HLX-1F2A...`, unique |
| `status` | enum | `scheduled | locked | processing | published | cancelled` |
| `scheduledAt`, `lockedAt`, `executedAt`, `publishedAt` | Date | |
| `executedBy` | ObjectId | Admin who ran it |
| `winnerCountSnapshot` | number | Captured at schedule time |
| `seedCommitment` | string | `SHA-256(seed)` |
| `seedSealed` | string | Raw seed, `select: false` |
| `seedReveal` | string \| null | Populated on publish |
| `participantsSnapshotHash`, `participantsSnapshotCount` | | Frozen at execute |
| `cancellationReason` | string | |

`entryKey` is an independent, private random value. `frozen` contains the private participant/token mapping, ordered indices and configuration snapshot. `verifiedAt` and `verifiedBy` are recorded on a successful verification POST. `publishedBy` and `cancelledBy` reference users.

**Indexes**: `{ tableId, scheduledAt }`, `{ status, scheduledAt }`, `identifier` (unique) and a partial unique `tableId` index for scheduled, locked and processing draws.

A partial unique index permits at most one active draw per table. frozen contains the private participant/user mapping, anonymous entry tokens and selected indices. verifiedAt and verifiedBy record staff replay. lockId is private.

## `drawresults`

| Field | Type |
| --- | --- |
| `drawId`, `tableId`, `userId` | ObjectId |
| `displayName`, `maskedIdentifier` | string |
| `participantIndex` | number |
| `placement` | number |
| `publishedAt` | Date |

**Indexes**: `{ drawId, placement }` is unique. `unique_numbered_draw_entry` enforces uniqueness of `{ drawId, participantIndex }` for numeric indexes. The partial filter preserves old illustrative rows with no snapshot index. New results require a numeric index; a token binds each placement to an anonymous entry. Never synthesize proof data for historical records.

## `notifications`

| Field | Type |
| --- | --- |
| `userId` | ObjectId |
| `category` | enum `system | account | table | draw | result | security` |
| `title`, `body`, `href` | string |
| `readAt` | Date \| null |

## `auditlogs`

Append-only. One document per sensitive action.

| Field | Type |
| --- | --- |
| `actorId` | ObjectId \| null |
| `action` | string e.g. `auth.login`, `draw.publish` |
| `entityType`, `entityId` | string |
| `ip`, `userAgent` | string |
| `metadata` | mixed |
| `createdAt` | Date |

## `platformsettings`

Singleton document returned/updated through `/admin/settings`. Fields include
`platformName`, `tagline`, `maintenanceMode`, `allowSignups`,
`requireEmailVerification`, `allowPaidEntry`, `allowDeposits`,
`allowWithdrawals`, `allowRealMoneyPrizes`, `minAge`, `jurisdictionsAllowed`,
`jurisdictionsBlocked`, `supportEmail`, `announcement`.

## Other collections

- EmailVerificationToken and PasswordResetToken: one-time opaque token digests, linked to a user, indexed for expiry. Expiry must be checked on read because MongoDB TTL deletion is asynchronous.
- MemberPreference: per-account profile and preference data, including pausedUntil for self-exclusion.
- Announcement: unique (kind, key), title, body, editor, publication status and timestamps. Kinds are banner, announcement, faq, page and template.
- SupportTicket: reference, member or guest ownership, subject, bounded reply history, status and timestamps.
- ReminderClaim: deterministic draw/schedule/user key with TTL for deduplication.

Use a replica set for multi-document atomicity. Standalone MongoDB supports local demonstrations with conditional updates and compensation, not equivalent crash recovery.
