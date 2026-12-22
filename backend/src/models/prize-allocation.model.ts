import { Schema, model, type InferSchemaType, type Types } from "mongoose";

const prizeAllocationSchema = new Schema(
  {
    drawId: { type: Schema.Types.ObjectId, ref: "Draw", required: true, immutable: true },
    tableId: { type: Schema.Types.ObjectId, ref: "Table", required: true, immutable: true },
    settlementId: { type: Schema.Types.ObjectId, ref: "Settlement", required: true, immutable: true },
    winnerNumber: { type: Number, required: true, min: 1, immutable: true },
    // Public draw alias (never the account identity).
    winnerReference: { type: String, required: true, immutable: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, immutable: true },
    tierLabel: { type: String, default: "", immutable: true },
    tierFromRank: { type: Number, required: true, immutable: true },
    tierToRank: { type: Number, required: true, immutable: true },
    tierBps: { type: Number, required: true, immutable: true },
    // This winner's effective share of the distributable pool, in basis points (may be fractional).
    shareBps: { type: Number, required: true, immutable: true },
    amount: { type: Schema.Types.Decimal128, required: true, immutable: true },
    currency: { type: String, required: true, immutable: true },
    // "credited_demo": demo credits posted. Real settlement is never performed.
    status: { type: String, enum: ["calculated", "credited_demo"], default: "calculated" },
    ledgerTxId: { type: Schema.Types.ObjectId, ref: "LedgerTransaction", default: null },
    verificationRef: { type: String, required: true, immutable: true },
  },
  { timestamps: true },
);

prizeAllocationSchema.index({ drawId: 1, winnerNumber: 1 }, { unique: true });
prizeAllocationSchema.index({ userId: 1, createdAt: -1 });
prizeAllocationSchema.pre(["deleteOne", "deleteMany", "findOneAndDelete", "replaceOne"], function () {
  throw new Error("Prize allocations are immutable");
});

export type PrizeAllocationDocument = InferSchemaType<typeof prizeAllocationSchema> & { _id: Types.ObjectId };
export const PrizeAllocation = model("PrizeAllocation", prizeAllocationSchema);
