import { Schema, model, type InferSchemaType, type Types } from "mongoose";

export const bidStatuses = ["reserved", "captured", "released"] as const;

const bidSchema = new Schema(
  {
    reference: { type: String, required: true, unique: true, immutable: true },
    tableId: { type: Schema.Types.ObjectId, ref: "Table", required: true, immutable: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, immutable: true },
    participantId: { type: Schema.Types.ObjectId, ref: "Participant", required: true, immutable: true },
    entrySequence: { type: Number, required: true, immutable: true },
    // Ordinal among this membership's bids; unique so a concurrent retry cannot exceed the limit.
    sequence: { type: Number, required: true, min: 1, immutable: true },
    amount: { type: Schema.Types.Decimal128, required: true, immutable: true },
    currency: { type: String, required: true, immutable: true },
    status: { type: String, enum: bidStatuses, default: "reserved", required: true },
    idempotencyKey: { type: String, required: true, unique: true, immutable: true, maxlength: 200 },
    reserveTxId: { type: Schema.Types.ObjectId, ref: "LedgerTransaction", default: null },
    settledTxId: { type: Schema.Types.ObjectId, ref: "LedgerTransaction", default: null },
  },
  { timestamps: true },
);

bidSchema.index({ participantId: 1, entrySequence: 1, sequence: 1 }, { unique: true });
bidSchema.index({ tableId: 1, status: 1, createdAt: -1 });
bidSchema.index({ userId: 1, createdAt: -1 });

export type BidDocument = InferSchemaType<typeof bidSchema> & { _id: Types.ObjectId };
export const Bid = model("Bid", bidSchema);
