import { Schema, model, type InferSchemaType, type Types } from "mongoose";

// Append-only history of every table configuration that was saved.
const tableConfigVersionSchema = new Schema(
  {
    tableId: { type: Schema.Types.ObjectId, ref: "Table", required: true, immutable: true },
    version: { type: Number, required: true, immutable: true },
    changedBy: { type: Schema.Types.ObjectId, ref: "User", default: null, immutable: true },
    changedFields: { type: [String], default: [], immutable: true },
    financialLocked: { type: Boolean, default: false, immutable: true },
    snapshot: { type: Schema.Types.Mixed, required: true, immutable: true },
  },
  { timestamps: true },
);

tableConfigVersionSchema.index({ tableId: 1, version: 1 }, { unique: true });
tableConfigVersionSchema.pre("save", function () {
  if (!this.isNew) throw new Error("Configuration versions are immutable");
});
tableConfigVersionSchema.pre(["updateOne", "updateMany", "findOneAndUpdate", "replaceOne", "deleteOne", "deleteMany", "findOneAndDelete"], function () {
  throw new Error("Configuration versions are immutable");
});

export type TableConfigVersionDocument = InferSchemaType<typeof tableConfigVersionSchema> & { _id: Types.ObjectId };
export const TableConfigVersion = model("TableConfigVersion", tableConfigVersionSchema);
