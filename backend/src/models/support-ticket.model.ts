import { Schema, model, type HydratedDocument, type InferSchemaType } from "mongoose";
import { createRawToken } from "../utils/crypto";

export const ticketStatuses = ["open", "in_progress", "answered", "resolved", "closed"] as const;
export const ticketTopics = ["account", "tables", "draws", "technical", "other"] as const;
export const maxMessages = 100;

const messageSchema = new Schema(
  {
    author: { type: String, enum: ["requester", "staff"], required: true },
    message: { type: String, required: true, trim: true, maxlength: 4000 },
    createdAt: { type: Date, required: true, default: Date.now },
  },
  { _id: false },
);

const supportTicketSchema = new Schema(
  {
    reference: {
      type: String,
      required: true,
      unique: true,
      immutable: true,
      default: () => `MD-${createRawToken(6).toUpperCase()}`,
    },
    userId: { type: Schema.Types.ObjectId, ref: "User", immutable: true, default: null },
    guestName: { type: String, maxlength: 120, immutable: true },
    guestEmail: { type: String, maxlength: 254, immutable: true },
    guestKeyHash: { type: String, immutable: true, select: false },
    subject: { type: String, required: true, maxlength: 140, immutable: true },
    topic: { type: String, enum: ticketTopics, required: true, immutable: true },
    status: { type: String, enum: ticketStatuses, required: true, default: "open" },
    messages: {
      type: [messageSchema],
      required: true,
      validate: (messages: unknown[]) => messages.length > 0 && messages.length <= maxMessages,
    },
  },
  { timestamps: true, optimisticConcurrency: true },
);

supportTicketSchema.index({ userId: 1, updatedAt: -1, _id: -1 });
supportTicketSchema.index({ status: 1, updatedAt: -1, _id: -1 });
supportTicketSchema.index({ updatedAt: -1, _id: -1 });

export type TicketDocument = HydratedDocument<InferSchemaType<typeof supportTicketSchema>>;
export const SupportTicket = model("SupportTicket", supportTicketSchema);
