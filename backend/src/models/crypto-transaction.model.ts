import { Schema, model, type InferSchemaType, type Types } from "mongoose";

// Provider-facing transfer record. A ledger entry is posted only when the
// transfer reaches its required confirmations. Only the simulated provider
// exists today, and it is refused in production.
const cryptoTransactionSchema = new Schema(
  {
    reference: { type: String, required: true, unique: true, immutable: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, immutable: true },
    accountId: { type: Schema.Types.ObjectId, ref: "WalletAccount", required: true, immutable: true },
    asset: { type: String, required: true, immutable: true },
    network: { type: String, required: true, immutable: true },
    direction: { type: String, enum: ["deposit", "withdrawal"], required: true, immutable: true },
    amount: { type: Schema.Types.Decimal128, required: true, immutable: true },
    decimals: { type: Number, required: true, immutable: true },
    provider: { type: String, required: true, immutable: true },
    providerReference: { type: String, required: true, immutable: true },
    confirmations: { type: Number, default: 0, min: 0 },
    requiredConfirmations: { type: Number, required: true, immutable: true },
    status: { type: String, enum: ["pending", "confirmed", "failed"], default: "pending" },
    ledgerTxId: { type: Schema.Types.ObjectId, ref: "LedgerTransaction", default: null },
    simulated: { type: Boolean, required: true, immutable: true },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", default: null, immutable: true },
  },
  { timestamps: true },
);

cryptoTransactionSchema.index({ provider: 1, providerReference: 1 }, { unique: true });
cryptoTransactionSchema.index({ userId: 1, createdAt: -1 });

export type CryptoTransactionDocument = InferSchemaType<typeof cryptoTransactionSchema> & { _id: Types.ObjectId };
export const CryptoTransaction = model("CryptoTransaction", cryptoTransactionSchema);
