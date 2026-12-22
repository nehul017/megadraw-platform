import { Schema, model, type InferSchemaType, type Types } from "mongoose";
import { Draw } from "./draw.model";

const drawResultSchema = new Schema(
  {
    drawId: { type: Schema.Types.ObjectId, ref: "Draw", required: true, index: true },
    tableId: { type: Schema.Types.ObjectId, ref: "Table", required: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", default: null },
    displayName: { type: String, required: true, trim: true, maxlength: 80 },
    maskedIdentifier: { type: String, default: "" },
    token: { type: String, default: "" },
    participantIndex: { type: Number, required: true, min: 0 },
    placement: { type: Number, required: true, min: 1 },
    publishedAt: { type: Date, required: true },
    isSample: { type: Boolean, default: false, required: true },
  },
  { timestamps: true },
);

drawResultSchema.index({ drawId: 1, placement: 1 }, { unique: true });
// Older illustrative results have no snapshot index. Preserve them without
// treating nulls as one participant. Every new result requires a numeric index.
drawResultSchema.index({ drawId: 1, participantIndex: 1 }, {
  name: "unique_numbered_draw_entry",
  unique: true,
  partialFilterExpression: { participantIndex: { $type: "number" } },
});
drawResultSchema.index({ publishedAt: -1 });
drawResultSchema.index({ userId: 1, publishedAt: -1 });

drawResultSchema.pre("save", function () {
  if (!this.isNew) throw new Error("Draw results are immutable");
});
drawResultSchema.pre([
  "updateOne", "updateMany", "findOneAndUpdate", "replaceOne", "findOneAndReplace",
  "deleteOne", "deleteMany", "findOneAndDelete",
], function () {
  throw new Error("Draw results are immutable");
});
drawResultSchema.pre("bulkWrite", function () {
  throw new Error("Draw results are immutable");
});
drawResultSchema.pre("deleteOne", { document: true, query: false }, function () {
  throw new Error("Draw results are immutable");
});

// Protect all readers (including legacy winner feeds and dashboard counters)
// while standalone MongoDB is staging a publication or recovering a partial batch.
drawResultSchema.pre(["find", "findOne", "countDocuments", "distinct"], async function () {
  const filter = this.getFilter().drawId;
  const ids = await Draw.distinct("_id", {
    status: "published",
    ...(filter ? { _id: filter } : {}),
  }).session(this.getOptions().session ?? null);
  this.and([{ drawId: { $in: ids } }]);
});

export type DrawResultDocument = InferSchemaType<typeof drawResultSchema> & {
  _id: Types.ObjectId;
};

export const DrawResult = model("DrawResult", drawResultSchema);
