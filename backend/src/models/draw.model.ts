import { randomBytes } from "node:crypto";
import { Schema, model, type InferSchemaType, type Types } from "mongoose";

export const drawStatuses = [
  "scheduled",
  "locked",
  "processing",
  "published",
  "cancelled",
] as const;
export type DrawStatus = (typeof drawStatuses)[number];

// Private directory. Only the draw-scoped tokens are ever part of a public proof.
const entrySchema = new Schema({
  participantId: { type: Schema.Types.ObjectId, required: true },
  userId: { type: Schema.Types.ObjectId, required: true },
  token: { type: String, required: true },
}, { _id: false });

const snapshotSchema = new Schema({
  entries: { type: [entrySchema], required: true },
  indices: { type: [Number], required: true },
  configuration: {
    tableName: String,
    capacity: Number,
    winnerCount: Number,
    rules: String,
    registrationOpensAt: Date,
    registrationClosesAt: Date,
    scheduledAt: Date,
    economy: { type: Schema.Types.Mixed, default: null },
    configVersion: Number,
  },
}, { _id: false });

const drawSchema = new Schema(
  {
    tableId: { type: Schema.Types.ObjectId, ref: "Table", required: true, index: true, immutable: true },
    identifier: { type: String, required: true, unique: true, trim: true, immutable: true },
    scheduledAt: { type: Date, required: true },
    lockedAt: { type: Date, default: null },
    lockId: { type: String, default: null, select: false },
    executedAt: { type: Date, default: null },
    verifiedAt: { type: Date, default: null },
    cancelledAt: { type: Date, default: null },
    cancelledBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    publishedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    publishedAt: { type: Date, default: null },
    status: { type: String, enum: drawStatuses, default: "scheduled", required: true },
    winnerCountSnapshot: { type: Number, required: true, min: 1 },
    participantsSnapshotHash: { type: String, default: "" },
    participantsSnapshotCount: { type: Number, default: 0 },
    frozen: { type: snapshotSchema, select: false },
    entryKey: {
      type: String, select: false, immutable: true,
      default(this: { isNew: boolean }) { return this.isNew ? randomBytes(32).toString("hex") : ""; },
    },
    seedCommitment: { type: String, default: "", immutable: true },
    seedSealed: { type: String, default: "", select: false, immutable: true },
    seedReveal: { type: String, default: "" },
    executedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    verifiedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    cancellationReason: { type: String, trim: true, default: "" },
    isSample: { type: Boolean, default: false, required: true },
  },
  { timestamps: true },
);

drawSchema.index({ tableId: 1, scheduledAt: -1 });
drawSchema.index({ status: 1, scheduledAt: 1 });
drawSchema.index({ tableId: 1 }, {
  name: "one_active_draw",
  unique: true,
  partialFilterExpression: { status: { $in: ["scheduled", "locked", "processing"] } },
});

// No document saves or replacement writes can bypass the lifecycle predicates.
drawSchema.pre("save", function () {
  if (!this.isNew) throw new Error("Use a conditional draw transition");
});
drawSchema.pre(["replaceOne", "findOneAndReplace"], function () {
  throw new Error("Draw replacement is not allowed");
});
drawSchema.pre("bulkWrite", function () {
  throw new Error("Bulk draw updates are not allowed");
});
drawSchema.pre(["deleteMany", "deleteOne", "findOneAndDelete"], function () {
  this.and([{ status: "scheduled", executedAt: null }]);
});
drawSchema.pre("deleteOne", { document: true, query: false }, function () {
  throw new Error("Use a conditional draw deletion");
});
drawSchema.pre(["updateOne", "updateMany", "findOneAndUpdate"], function () {
  const update = this.getUpdate();
  if (!update || Array.isArray(update)) throw new Error("Invalid draw update");
  this.and([{ status: { $nin: ["published", "cancelled"] } }]);
  for (const [op, fields] of Object.entries(update)) {
    if (!["$set", "$unset", "$setOnInsert"].includes(op)) throw new Error("Invalid draw operation");
    for (const path of Object.keys(fields)) {
      if (/^(frozen|participantsSnapshotHash|participantsSnapshotCount|executedAt)(\.|$)/.test(path)) {
        this.and([{ executedAt: null, frozen: { $exists: false }, status: "locked" }]);
      }
      if (path === "winnerCountSnapshot" || path === "scheduledAt") {
        this.and([{ status: "scheduled" }]);
      }
    }
  }
});

export type DrawDocument = InferSchemaType<typeof drawSchema> & { _id: Types.ObjectId };

export const Draw = model("Draw", drawSchema);
