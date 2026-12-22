import { Schema, model, type InferSchemaType, type Types } from "mongoose";

// One record per draw. Captures the inputs to prize allocation so the
// calculation can be independently recomputed from published data.
const settlementSchema = new Schema(
  {
    drawId: { type: Schema.Types.ObjectId, ref: "Draw", required: true, unique: true, immutable: true },
    tableId: { type: Schema.Types.ObjectId, ref: "Table", required: true, immutable: true },
    kind: { type: String, enum: ["prize", "refund"], required: true, immutable: true },
    status: { type: String, enum: ["processing", "completed"], default: "processing" },
    currency: { type: String, required: true, immutable: true },
    decimals: { type: Number, required: true, immutable: true },
    configVersion: { type: Number, default: 1, immutable: true },
    grossPool: { type: Schema.Types.Decimal128, default: () => "0" },
    deduction: { type: Schema.Types.Decimal128, default: () => "0" },
    deductionBps: { type: Number, default: 0 },
    distributable: { type: Schema.Types.Decimal128, default: () => "0" },
    allocated: { type: Schema.Types.Decimal128, default: () => "0" },
    roundingRemainder: { type: Schema.Types.Decimal128, default: () => "0" },
    capturedEntries: { type: Number, default: 0 },
    releasedEntries: { type: Number, default: 0 },
    verificationHash: { type: String, default: "" },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

export type SettlementDocument = InferSchemaType<typeof settlementSchema> & { _id: Types.ObjectId };
export const Settlement = model("Settlement", settlementSchema);
