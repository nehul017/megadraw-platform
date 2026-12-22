import { Schema, model, type InferSchemaType, type Types } from "mongoose";

export const INTERNAL_ASSET = "DEMO_CREDIT";
export const INTERNAL_DECIMALS = 2;
export const walletKinds = ["internal", "crypto"] as const;
export type WalletKind = (typeof walletKinds)[number];

// Balances are projections of committed ledger postings. They change only
// through ledger.service, which keeps them reconcilable with the journal.
const walletAccountSchema = new Schema(
  {
    accountNumber: { type: String, required: true, unique: true, immutable: true },
    kind: { type: String, enum: walletKinds, required: true, immutable: true },
    asset: { type: String, required: true, immutable: true, maxlength: 50 },
    decimals: { type: Number, required: true, immutable: true },
    ownerType: { type: String, enum: ["user", "system"], required: true, immutable: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", default: null, immutable: true },
    // System purpose, e.g. ISSUANCE, TABLE_POOL:<id>, ROUNDING, DEDUCTIONS.
    purpose: { type: String, default: "", immutable: true, maxlength: 80 },
    available: { type: Schema.Types.Decimal128, required: true, default: () => "0" },
    reserved: { type: Schema.Types.Decimal128, required: true, default: () => "0" },
    // Issuance/clearing accounts are contra accounts and may be negative.
    allowNegative: { type: Boolean, default: false, immutable: true },
    status: { type: String, enum: ["active", "frozen"], default: "active" },
    // In-flight journal ids; makes each posting apply at most once without a
    // multi-document transaction and lets recovery find partial applications.
    pending: { type: [Schema.Types.ObjectId], default: [], select: false },
    simulated: { type: Boolean, default: false, immutable: true },
  },
  { timestamps: true },
);

walletAccountSchema.index({ userId: 1, kind: 1, asset: 1 }, {
  unique: true, partialFilterExpression: { ownerType: "user" },
});
walletAccountSchema.index({ asset: 1, purpose: 1 }, {
  unique: true, partialFilterExpression: { ownerType: "system" },
});
walletAccountSchema.index({ pending: 1 });

walletAccountSchema.pre(["deleteOne", "deleteMany", "findOneAndDelete"], function () {
  throw new Error("Wallet accounts cannot be deleted");
});

export type WalletAccountDocument = InferSchemaType<typeof walletAccountSchema> & { _id: Types.ObjectId };
export const WalletAccount = model("WalletAccount", walletAccountSchema);
