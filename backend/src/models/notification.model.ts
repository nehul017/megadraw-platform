import { Schema, model, type InferSchemaType, type Types } from "mongoose";

export const notificationCategories = [
  "system",
  "account",
  "table",
  "draw",
  "result",
  "security",
] as const;
export type NotificationCategory = (typeof notificationCategories)[number];

const notificationSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    category: {
      type: String,
      enum: notificationCategories,
      default: "system",
      required: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    body: { type: String, required: true, trim: true, maxlength: 600 },
    href: { type: String, default: "", maxlength: 240 },
    readAt: { type: Date, default: null },
    metadata: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true },
);

notificationSchema.index({ userId: 1, createdAt: -1 });
notificationSchema.index({ userId: 1, _id: -1 });
notificationSchema.index({ userId: 1, readAt: 1 });

export type NotificationDocument = InferSchemaType<typeof notificationSchema> & {
  _id: Types.ObjectId;
};

export const Notification = model("Notification", notificationSchema);

// Separate claims also deduplicate email-only reminders without creating a
// visible inbox entry. MongoDB's _id index arbitrates concurrent workers.
const reminderClaimSchema = new Schema({
  _id: { type: String, required: true },
  expiresAt: { type: Date, required: true, expires: 0 },
});

export const ReminderClaim = model("ReminderClaim", reminderClaimSchema);

export function notificationItem(item: NotificationDocument) {
  return {
    id: item._id.toString(),
    category: item.category,
    title: item.title,
    body: item.body,
    href: internalHref(item.href) || null,
    readAt: item.readAt?.toISOString() ?? null,
    createdAt: item.createdAt.toISOString(),
  };
}

export function internalHref(href?: string | null) {
  return href && href.length <= 240 && /^\/(?!\/)/.test(href) && !/[\\\s]/.test(href)
    ? href
    : "";
}
