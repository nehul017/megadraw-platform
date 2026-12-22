import type { Request, Response } from "express";
import { Error as MongooseError } from "mongoose";
import type { z } from "zod";
import { maxMessages, SupportTicket, type TicketDocument } from "../models/support-ticket.model";
import { User } from "../models/user.model";
import { recordAudit } from "../services/audit.service";
import { notify } from "../services/notify.service";
import { AppError } from "../utils/app-error";
import { createRawToken, hashToken } from "../utils/crypto";
import type {
  contactBody, guestAccess, replyBody, statusBody, ticketBody, ticketParams, ticketQuery,
} from "../validators/support.validators";

type Audience = "guest" | "member" | "staff";

function summary(ticket: TicketDocument) {
  return {
    reference: ticket.reference,
    topic: ticket.topic,
    subject: ticket.subject,
    status: ticket.status,
    source: ticket.userId ? "member" : "guest",
    createdAt: ticket.createdAt,
    updatedAt: ticket.updatedAt,
  };
}

async function detail(ticket: TicketDocument, audience: Audience) {
  const thread = {
    ...summary(ticket),
    messages: ticket.messages.map(({ author, message, createdAt }) => ({ author, message, createdAt })),
    canReply: ticket.status !== "closed" && ticket.messages.length < maxMessages,
  };
  if (audience !== "staff") return thread;

  if (!ticket.userId) {
    return { ...thread, requester: { name: ticket.guestName, email: ticket.guestEmail } };
  }
  const member = await User.findById(ticket.userId).select("fullName email").lean();
  return { ...thread, requester: member ? { name: member.fullName, email: member.email } : null };
}

function audit(req: Request, ticket: TicketDocument, audience: Audience, action: string, from?: string) {
  return recordAudit({
    req,
    actorId: audience === "guest" ? null : req.user!.id,
    action: `support.${action}`,
    entityType: "support_ticket",
    entityId: ticket.reference,
    metadata: { audience, status: ticket.status, ...(from && { from }) },
  });
}

export function createTicket(audience: "guest" | "member") {
  return async (req: Request, res: Response) => {
    const { subject, topic, message } = req.validated!.body as z.infer<typeof ticketBody>;
    const guest = audience === "guest" ? req.validated!.body as z.infer<typeof contactBody> : null;
    const accessKey = guest ? createRawToken(16) : null;
    const ticket = await SupportTicket.create({
      subject, topic,
      messages: [{ author: "requester", message }],
      ...(guest && accessKey
        ? { guestName: guest.name, guestEmail: guest.email, guestKeyHash: hashToken(accessKey) }
        : { userId: req.user!.id }),
    });
    await audit(req, ticket, audience, "created");
    const data = guest
      ? { reference: ticket.reference, accessKey }
      : { ticket: await detail(ticket, audience) };
    res.status(201).json({ success: true, data });
  };
}

export function listTickets(audience: "member" | "staff") {
  return async (req: Request, res: Response) => {
    const { page, pageSize, status, reference } = req.validated!.query as z.infer<typeof ticketQuery>;
    const filter = {
      ...(audience === "member" && { userId: req.user!.id }),
      ...(status && { status }),
      ...(reference && { reference }),
    };
    const [tickets, total] = await Promise.all([
      SupportTicket.find(filter).select("reference topic subject status userId createdAt updatedAt")
        .sort({ updatedAt: -1, _id: -1 }).skip((page - 1) * pageSize).limit(pageSize),
      SupportTicket.countDocuments(filter),
    ]);
    res.json({
      success: true,
      data: {
        items: tickets.map(summary),
        pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) },
      },
    });
  };
}

async function findTicket(req: Request, audience: Audience) {
  // A reference identifies a ticket, never its owner. Guest email is not verified.
  const guest = audience === "guest" ? req.validated!.body as z.infer<typeof guestAccess> : null;
  const { reference } = guest ?? (req.validated!.params as z.infer<typeof ticketParams>);
  const ticket = await SupportTicket.findOne({
    reference,
    ...(guest && { userId: null, guestKeyHash: hashToken(guest.accessKey) }),
    ...(audience === "member" && { userId: req.user!.id }),
  });
  if (!ticket) throw new AppError("Ticket not found.", 404);
  return ticket;
}

export function getTicket(audience: Audience) {
  return async (req: Request, res: Response) => {
    const ticket = await findTicket(req, audience);
    if (audience === "staff") await audit(req, ticket, audience, "viewed");
    res.json({ success: true, data: { ticket: await detail(ticket, audience) } });
  };
}

async function saveUpdate(req: Request, res: Response, ticket: TicketDocument, audience: Audience,
  action: "replied" | "status_changed", from: string) {
  try {
    await ticket.save();
  } catch (error) {
    if (error instanceof MongooseError.VersionError) {
      throw new AppError("The conversation changed. Refresh before trying again.", 409);
    }
    throw error;
  }
  await audit(req, ticket, audience, action, from);
  if (audience === "staff" && ticket.userId) {
    // Notification delivery must not turn a persisted reply into a retry.
    try {
      await notify(
        ticket.userId.toString(), "system",
        action === "replied" ? "Support replied" : "Support status updated",
        `Ticket ${ticket.reference} is now ${ticket.status.replace("_", " ")}.`,
        `/dashboard/support?ticket=${ticket.reference}`,
      );
    } catch {
      console.error("Could not deliver support notification", ticket.reference);
    }
  }
  res.json({ success: true, data: { ticket: await detail(ticket, audience) } });
}

export function replyToTicket(audience: Audience) {
  return async (req: Request, res: Response) => {
    const ticket = await findTicket(req, audience);
    const from = ticket.status;
    if (from === "closed") throw new AppError("This ticket is closed.", 409);
    if (ticket.messages.length >= maxMessages) throw new AppError("Please open a new ticket.", 409);
    const { message } = req.validated!.body as z.infer<typeof replyBody>;
    const staff = audience === "staff";
    ticket.messages.push({ author: staff ? "staff" : "requester", message, createdAt: new Date() });
    ticket.status = staff ? "answered" : "open";
    await saveUpdate(req, res, ticket, audience, "replied", from);
  };
}

export async function changeStatus(req: Request, res: Response) {
  const ticket = await findTicket(req, "staff");
  const { status } = req.validated!.body as z.infer<typeof statusBody>;
  const from = ticket.status;
  if (from === status) throw new AppError("Ticket already has that status.", 409);
  ticket.status = status;
  await saveUpdate(req, res, ticket, "staff", "status_changed", from);
}
