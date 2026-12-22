import { Schema, model, type InferSchemaType, type Types } from "mongoose";

export const tableStatuses = [
  "draft",
  "upcoming",
  "open",
  "almost_full",
  "full",
  "closed",
  "drawing",
  "completed",
  "cancelled",
] as const;
export type TableStatus = (typeof tableStatuses)[number];

export function occupancyStatus(count: number, capacity: number): TableStatus {
  if (count >= capacity) return "full";
  return count * 100 >= capacity * 85 ? "almost_full" : "open";
}

export const tableShapes = ["circle", "oval", "poker", "vip", "themed"] as const;
export const tableThemes = ["emerald", "royal", "midnight", "gold", "crimson"] as const;
export const tableCategories = ["classic", "high_roller", "vip", "community", "special"] as const;
export const winnerSelectionMethods = ["uniform_csprng"] as const;
export const tiePolicies = ["unique_positions"] as const;
export const publicationModes = ["manual_after_verification"] as const;

const tierSchema = new Schema({
  fromRank: { type: Number, required: true, min: 1, validate: Number.isInteger },
  toRank: { type: Number, required: true, min: 1, validate: Number.isInteger },
  // Share of the distributable pool for the whole tier, in basis points.
  bps: { type: Number, required: true, min: 1, max: 10_000, validate: Number.isInteger },
  label: { type: String, trim: true, maxlength: 40, default: "" },
}, { _id: false });

// Internal demo credits only. Amounts are integer minor units (1 credit = 100).
const economySchema = new Schema({
  currency: { type: String, enum: ["DEMO_CREDIT"], default: "DEMO_CREDIT", required: true },
  joiningFee: { type: Schema.Types.Decimal128, default: () => "0" },
  bidding: {
    enabled: { type: Boolean, default: false },
    minBid: { type: Schema.Types.Decimal128, default: () => "0" },
    maxBid: { type: Schema.Types.Decimal128, default: () => "0" },
    defaultBid: { type: Schema.Types.Decimal128, default: () => "0" },
    increment: { type: Schema.Types.Decimal128, default: () => "0" },
    maxBidsPerUser: { type: Number, default: 1, min: 1, max: 50 },
    deadline: { type: Date, default: null },
  },
  payout: {
    deductionBps: { type: Number, default: 0, min: 0, max: 3000, validate: Number.isInteger },
    deductionLabel: { type: String, trim: true, maxlength: 60, default: "" },
    tiers: { type: [tierSchema], default: [] },
  },
  winnerSelection: { type: String, enum: winnerSelectionMethods, default: "uniform_csprng" },
  tiePolicy: { type: String, enum: tiePolicies, default: "unique_positions" },
  publication: { type: String, enum: publicationModes, default: "manual_after_verification" },
}, { _id: false });

const tableSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    summary: { type: String, required: true, trim: true, maxlength: 240 },
    description: { type: String, trim: true, maxlength: 2000, default: "" },
    rules: { type: String, trim: true, maxlength: 1200, default: "" },
    featured: { type: Boolean, default: false },
    bannerAccent: {
      type: String,
      enum: ["emerald", "violet", "gold", "slate"],
      default: "emerald",
    },
    maxParticipants: { type: Number, required: true, min: 2, max: 10_000, validate: Number.isInteger },
    winnerCount: { type: Number, required: true, min: 1, validate: Number.isInteger },
    currentParticipants: { type: Number, required: true, default: 0, min: 0, validate: Number.isInteger },
    status: { type: String, enum: tableStatuses, default: "open", required: true },
    registrationOpen: { type: Boolean, default: true, required: true },
    registrationOpensAt: { type: Date, default: null },
    registrationClosesAt: { type: Date, default: null },
    drawScheduledAt: { type: Date, required: true },
    visibility: {
      type: String,
      enum: ["public", "unlisted"],
      default: "public",
      required: true,
    },
    participationMode: {
      type: String,
      enum: ["free", "paid"],
      default: "free",
      required: true,
    },
    isSample: { type: Boolean, default: false, required: true },
    category: { type: String, enum: tableCategories, default: "classic" },
    shape: { type: String, enum: tableShapes, default: "oval" },
    theme: { type: String, enum: tableThemes, default: "emerald" },
    imageUrl: { type: String, trim: true, maxlength: 500, default: "" },
    eligibility: { type: String, trim: true, maxlength: 600, default: "" },
    // Null keeps the legacy rule: the draw needs at least one entry per winner.
    minParticipants: { type: Number, default: null, min: 2, max: 10_000 },
    economy: { type: economySchema, default: () => ({}) },
    configVersion: { type: Number, default: 1, min: 1 },
    financialLockedAt: { type: Date, default: null },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    cancelledAt: { type: Date, default: null },
    cancellationReason: { type: String, trim: true, default: "" },
  },
  { timestamps: true },
);

tableSchema.index({ status: 1, registrationOpen: 1, drawScheduledAt: 1 });
tableSchema.index({ visibility: 1, status: 1, drawScheduledAt: 1 });
tableSchema.index({ status: 1, registrationOpensAt: 1 });
tableSchema.index({ status: 1, registrationClosesAt: 1 });

tableSchema.pre("validate", function preValidate() {
  if (this.winnerCount >= this.maxParticipants) {
    this.invalidate("winnerCount", "Winner count must be lower than participant capacity");
  }
  if (this.minParticipants != null && (!Number.isInteger(this.minParticipants) || this.minParticipants > this.maxParticipants)) {
    this.invalidate("minParticipants", "Minimum participants cannot exceed capacity");
  }
  if (this.currentParticipants > this.maxParticipants) {
    this.invalidate("maxParticipants", "Capacity cannot be lower than occupancy");
  }
  const { registrationOpensAt: start, registrationClosesAt: end, drawScheduledAt: draw } = this;
  if (start && start >= (end ?? draw)) {
    this.invalidate("registrationOpensAt", "Registration must open before closing");
  }
  if (end && end > draw) {
    this.invalidate("registrationClosesAt", "Registration cannot close after the draw");
  }
});

export type TableDocument = InferSchemaType<typeof tableSchema> & { _id: Types.ObjectId };

export const Table = model("Table", tableSchema);
