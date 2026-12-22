import { Schema, model, type InferSchemaType } from "mongoose";

export const lockedMoneyFlags = Object.freeze({
  allowPaidEntry: false,
  allowDeposits: false,
  allowWithdrawals: false,
  allowRealMoneyPrizes: false,
  allowRealMoneyWallet: false,
  allowPaymentGateway: false,
  allowCashOut: false,
  allowPayouts: false,
} as const);

const disabled = {
  type: Boolean,
  default: false,
  immutable: true,
  validate: (value: boolean) => value === false,
  // Ignore any enabled value left by pre-MegaDraw installations.
  get: () => false,
} as const;

const platformSettingsSchema = new Schema(
  {
    key: { type: String, required: true, unique: true, trim: true },
    platformName: { type: String, default: "MegaDraw", trim: true, maxlength: 80 },
    logoUrl: { type: String, default: "", trim: true, maxlength: 500 },
    tagline: { type: String, default: "", trim: true, maxlength: 240 },
    maintenanceMode: { type: Boolean, default: false },
    allowSignups: { type: Boolean, default: true },
    allowPaidEntry: disabled,
    allowDeposits: disabled,
    allowWithdrawals: disabled,
    allowRealMoneyPrizes: disabled,
    allowRealMoneyWallet: disabled,
    allowPaymentGateway: disabled,
    allowCashOut: disabled,
    allowPayouts: disabled,
    requireEmailVerification: { type: Boolean, default: true },
    requireVerifiedStaff: { type: Boolean, default: true },
    minAge: { type: Number, default: 18, min: 18, max: 99 },
    jurisdictionsAllowed: { type: [String], default: [] },
    jurisdictionsBlocked: { type: [String], default: [] },
    supportEmail: { type: String, default: "", trim: true },
    emailSenderName: { type: String, default: "MegaDraw", trim: true, maxlength: 80 },
    emailReplyTo: { type: String, default: "", trim: true, maxlength: 254 },
    emailNotificationsEnabled: { type: Boolean, default: true },
    inAppNotificationsEnabled: { type: Boolean, default: true },
    announcement: { type: String, default: "", trim: true, maxlength: 400 },
  },
  { timestamps: true },
);

export type PlatformSettingsDocument = InferSchemaType<typeof platformSettingsSchema>;

export const PlatformSettings = model("PlatformSettings", platformSettingsSchema);

export async function getPlatformSettings() {
  const existing = await PlatformSettings.findOne({ key: "singleton" });
  if (existing) return existing;
  return PlatformSettings.findOneAndUpdate(
    { key: "singleton" },
    { $setOnInsert: { key: "singleton" } },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
  );
}
