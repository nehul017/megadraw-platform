import { z } from "zod";
import { ticketStatuses, ticketTopics } from "../models/support-ticket.model";

const reference = z.string().trim().toUpperCase().regex(/^MD-[0-9A-F]{12}$/);
const singleLine = z.string().trim().regex(/^[^\p{Cc}\p{Zl}\p{Zp}]+$/u, "Use a single line.");
const message = z.string().trim().min(1, "Enter a message.").max(4000)
  .refine((text) => !/\p{Cc}/u.test(text.replace(/[\r\n\t]/g, "")), "Remove control characters.");

export const ticketParams = z.strictObject({ reference });
export const ticketBody = z.strictObject({
  subject: singleLine.min(3, "Subject must be at least 3 characters.").max(140),
  topic: z.enum(ticketTopics),
  message: message.refine((text) => text.length >= 10, "Add at least 10 characters of detail."),
});
export const contactBody = ticketBody.extend({
  name: singleLine.min(2, "Name must be at least 2 characters.").max(120),
  email: z.string().trim().max(254).toLowerCase().pipe(z.email()),
});
export const guestAccess = ticketParams.extend({
  accessKey: z.string().trim().regex(/^[0-9a-f]{32}$/),
});
export const replyBody = z.strictObject({ message });
export const guestReplyBody = guestAccess.extend({ message });
export const statusBody = z.strictObject({ status: z.enum(ticketStatuses) });
export const ticketQuery = z.strictObject({
  page: z.string().regex(/^[1-9]\d{0,4}$/).transform(Number).default(1),
  pageSize: z.string().regex(/^[1-9]\d?$/).transform(Number).pipe(z.number().max(50)).default(10),
  status: z.enum(ticketStatuses).optional(),
  reference: reference.optional(),
});
