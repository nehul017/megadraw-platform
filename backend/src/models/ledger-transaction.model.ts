import { Schema, model, type InferSchemaType, type Types } from "mongoose";

export const ledgerTypes = [
  "DEMO_CREDIT_GRANT",
  "ADMIN_CREDIT_ALLOCATION",
  "JOIN_FEE_RESERVE",
  "JOIN_FEE_RELEASE",
  "JOIN_FEE_CAPTURE",
  "BID_RESERVE",
  "BID_RELEASE",
  "BID_CAPTURE",
  "PLATFORM_DEDUCTION",
  "PRIZE_ALLOCATION",
  "ROUNDING_REMAINDER",
  "POOL_REFUND",
  "CRYPTO_DEPOSIT_SIMULATED",
  "COMPENSATION",
] as const;
export type LedgerType = (typeof ledgerTypes)[number];

export const buckets = ["available", "reserved"] as const;
export type Bucket = (typeof buckets)[number];

const postingSchema = new Schema({
  accountId: { type: Schema.Types.ObjectId, ref: "WalletAccount", required: true },
  bucket: { type: String, enum: buckets, required: true },
  // Signed minor units. The postings of one journal always sum to zero.
  amount: { type: Schema.Types.Decimal128, required: true },
}, { _id: false });

const ledgerTransactionSchema = new Schema(
  {
    reference: { type: String, required: true, unique: true, immutable: true },
    idempotencyKey: { type: String, required: true, unique: true, immutable: true, maxlength: 200 },
    type: { type: String, enum: ledgerTypes, required: true, immutable: true },
    kind: { type: String, enum: ["internal", "crypto"], required: true, immutable: true },
    asset: { type: String, required: true, immutable: true },
    decimals: { type: Number, required: true, immutable: true },
    postings: { type: [postingSchema], required: true, immutable: true },
    // Absolute value moved, for display. Postings are the source of truth.
    amount: { type: Schema.Types.Decimal128, required: true, immutable: true },
    state: { type: String, enum: ["pending", "committed", "failed"], default: "pending", required: true },
    failureReason: { type: String, default: "" },
    userIds: { type: [Schema.Types.ObjectId], default: [], immutable: true },
    tableId: { type: Schema.Types.ObjectId, ref: "Table", default: null, immutable: true },
    drawId: { type: Schema.Types.ObjectId, ref: "Draw", default: null, immutable: true },
    participantId: { type: Schema.Types.ObjectId, default: null, immutable: true },
    bidId: { type: Schema.Types.ObjectId, default: null, immutable: true },
    reversalOf: { type: Schema.Types.ObjectId, ref: "LedgerTransaction", default: null, immutable: true },
    memo: { type: String, default: "", maxlength: 240, immutable: true },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", default: null, immutable: true },
    simulated: { type: Boolean, default: false, immutable: true },
    committedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

ledgerTransactionSchema.index({ userIds: 1, createdAt: -1 });
ledgerTransactionSchema.index({ state: 1, createdAt: 1 });
ledgerTransactionSchema.index({ tableId: 1, type: 1 });
ledgerTransactionSchema.index({ "postings.accountId": 1, state: 1 });
// At most one compensation per journal.
ledgerTransactionSchema.index({ reversalOf: 1 }, {
  unique: true, partialFilterExpression: { reversalOf: { $type: "objectId" } },
});

// Journals are append-only. The only permitted write is the single state
// transition pending -> committed|failed, guarded by state in the filter.
ledgerTransactionSchema.pre("save", function () {
  if (!this.isNew) throw new Error("Ledger entries are immutable");
});
ledgerTransactionSchema.pre(["updateMany", "replaceOne", "findOneAndReplace", "deleteOne", "deleteMany", "findOneAndDelete"], function () {
  throw new Error("Ledger entries are immutable");
});
ledgerTransactionSchema.pre("bulkWrite", function () {
  throw new Error("Ledger entries are immutable");
});
ledgerTransactionSchema.pre(["updateOne", "findOneAndUpdate"], function () {
  const filter = this.getFilter();
  const update = this.getUpdate() as { $set?: Record<string, unknown> } | null;
  const keys = Object.keys(update ?? {});
  const fields = Object.keys(update?.$set ?? {});
  if (filter.state !== "pending" || keys.some((key) => key !== "$set") ||
      fields.some((field) => !["state", "failureReason", "committedAt", "updatedAt"].includes(field))) {
    throw new Error("Ledger entries are immutable");
  }
});

export type LedgerTransactionDocument = InferSchemaType<typeof ledgerTransactionSchema> & { _id: Types.ObjectId };
export const LedgerTransaction = model("LedgerTransaction", ledgerTransactionSchema);
