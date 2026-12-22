import { Schema, model } from "mongoose";

export const contentKinds = ["announcement", "banner", "faq", "page", "template"] as const;
const announcementSchema = new Schema({
  kind: { type: String, enum: contentKinds, required: true },
  key: { type: String, required: true, maxlength: 64 },
  title: { type: String, required: true, maxlength: 120 },
  body: { type: String, required: true, maxlength: 5000 },
  published: { type: Boolean, default: false },
  editor: { type: Schema.Types.ObjectId, ref: "User", required: true },
}, { timestamps: true });
announcementSchema.index({ kind: 1, key: 1 }, { unique: true });
announcementSchema.index({ published: 1, kind: 1, updatedAt: -1 });
export const Announcement = model("Announcement", announcementSchema);
