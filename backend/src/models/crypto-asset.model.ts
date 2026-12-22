import { Schema, model, type InferSchemaType, type Types } from "mongoose";

// An asset is identified by symbol AND network. USDT on Ethereum and USDT on
// Tron are different assets with separate wallets and ledgers.
const cryptoAssetSchema = new Schema(
  {
    key: { type: String, required: true, unique: true, immutable: true, match: /^[A-Z0-9]{2,10}:[a-z0-9-]{2,30}$/ },
    symbol: { type: String, required: true, immutable: true, uppercase: true, trim: true, maxlength: 10 },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    network: { type: String, required: true, immutable: true, lowercase: true, trim: true, maxlength: 30 },
    decimals: { type: Number, required: true, immutable: true, min: 0, max: 18, validate: Number.isInteger },
    provider: { type: String, default: "unconfigured", trim: true, maxlength: 60 },
    requiredConfirmations: { type: Number, default: 3, min: 1, max: 1000 },
    // Visibility only. Deposits, withdrawals and wagering stay locked by
    // PlatformSettings regardless of this value.
    displayEnabled: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export type CryptoAssetDocument = InferSchemaType<typeof cryptoAssetSchema> & { _id: Types.ObjectId };
export const CryptoAsset = model("CryptoAsset", cryptoAssetSchema);

export const defaultCryptoAssets = [
  { key: "BTC:bitcoin", symbol: "BTC", name: "Bitcoin", network: "bitcoin", decimals: 8, requiredConfirmations: 3 },
  { key: "ETH:ethereum", symbol: "ETH", name: "Ether", network: "ethereum", decimals: 18, requiredConfirmations: 12 },
  { key: "USDT:ethereum", symbol: "USDT", name: "Tether USD (ERC-20)", network: "ethereum", decimals: 6, requiredConfirmations: 12 },
  { key: "USDT:tron", symbol: "USDT", name: "Tether USD (TRC-20)", network: "tron", decimals: 6, requiredConfirmations: 20 },
] as const;

export async function ensureCryptoAssets() {
  await Promise.all(defaultCryptoAssets.map((asset) => CryptoAsset.updateOne(
    { key: asset.key }, { $setOnInsert: asset }, { upsert: true },
  )));
}
