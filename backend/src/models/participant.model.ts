import { Schema, model, type InferSchemaType, type Types } from "mongoose";

export const participantStatuses = ["active", "withdrawn"] as const;

const participantSchema = new Schema(
  {
    tableId: { type: Schema.Types.ObjectId, ref: "Table", required: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    status: { type: String, enum: participantStatuses, default: "active", required: true },
    joinedAt: { type: Date, default: Date.now, required: true },
    withdrawnAt: { type: Date, default: null },
    // Client-supplied key of the join that created the current membership.
    joinKey: { type: String, default: "", maxlength: 120 },
    // Demo-credit joining fee reserved for the current membership (minor units).
    joiningFee: { type: Schema.Types.Decimal128, default: () => "0" },
    joiningFeeTxId: { type: Schema.Types.ObjectId, ref: "LedgerTransaction", default: null },
    bidCount: { type: Number, default: 0, min: 0 },
    // Increments on every re-entry so each membership has distinct ledger keys.
    entrySequence: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true },
);

participantSchema.index({ tableId: 1, userId: 1 }, { unique: true });
participantSchema.index({ userId: 1, status: 1 });
participantSchema.index({ tableId: 1, status: 1, joinedAt: 1, _id: 1 });

export type ParticipantDocument = InferSchemaType<typeof participantSchema> & {
  _id: Types.ObjectId;
};

export const Participant = model("Participant", participantSchema);
