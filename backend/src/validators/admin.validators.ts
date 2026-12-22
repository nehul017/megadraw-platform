import { z } from "zod";
import { userRoles } from "../types/user";
import {
  publicationModes, tableCategories, tableShapes, tableThemes, tiePolicies, winnerSelectionMethods,
} from "../models/table.model";

const credits = z.string().trim().regex(/^\d{1,7}(?:\.\d{1,2})?$/, "Use a credit amount with up to two decimals");
const percent = z.number().min(0).max(100);

const economySchema = z.strictObject({
  currency: z.literal("DEMO_CREDIT").optional(),
  joiningFee: credits.optional(),
  bidding: z.strictObject({
    enabled: z.boolean(),
    minBid: credits.optional(),
    maxBid: credits.optional(),
    defaultBid: credits.optional(),
    increment: credits.optional(),
    maxBidsPerUser: z.number().int().min(1).max(50).optional(),
    deadline: z.iso.datetime({ offset: true }).nullable().optional(),
  }).optional(),
  payout: z.strictObject({
    deductionPercent: z.number().min(0).max(30).optional(),
    deductionLabel: z.string().trim().max(60).optional(),
    tiers: z.array(z.strictObject({
      fromRank: z.number().int().min(1).max(10_000),
      toRank: z.number().int().min(1).max(10_000),
      percent: percent.positive(),
      label: z.string().trim().max(40).optional(),
    })).max(50).optional(),
  }).optional(),
  winnerSelection: z.enum(winnerSelectionMethods).optional(),
  tiePolicy: z.enum(tiePolicies).optional(),
  publication: z.enum(publicationModes).optional(),
});

const tableFields = z.strictObject({
    name: z.string().trim().min(2).max(80),
    summary: z.string().trim().min(8).max(240),
    description: z.string().trim().max(2000).optional(),
    rules: z.string().trim().max(1200).optional(),
    bannerAccent: z.enum(["emerald", "violet", "gold", "slate"]).optional(),
    maxParticipants: z.number().int().min(2).max(10_000),
    winnerCount: z.number().int().min(1),
    drawScheduledAt: z.iso.datetime({ offset: true }),
    registrationOpensAt: z.iso.datetime({ offset: true }).nullable().optional(),
    registrationClosesAt: z.iso.datetime({ offset: true }).nullable().optional(),
    registrationOpen: z.boolean().optional(),
    featured: z.boolean().optional(),
    status: z.enum(["draft", "upcoming", "open", "closed"]).optional(),
    visibility: z.enum(["public", "unlisted"]).optional(),
    participationMode: z.literal("free").optional(),
    category: z.enum(tableCategories).optional(),
    shape: z.enum(tableShapes).optional(),
    theme: z.enum(tableThemes).optional(),
    imageUrl: z.union([z.literal(""), z.url({ protocol: /^https$/ }).max(500)]).optional(),
    eligibility: z.string().trim().max(600).optional(),
    minParticipants: z.number().int().min(2).max(10_000).nullable().optional(),
    economy: economySchema.optional(),
  });

export const createTableSchema = tableFields
  .refine((value) => value.winnerCount < value.maxParticipants, {
    message: "Winner count must be lower than participant capacity",
    path: ["winnerCount"],
  })
  .refine((value) => value.minParticipants == null || value.minParticipants <= value.maxParticipants, {
    message: "Minimum participants cannot exceed capacity",
    path: ["minParticipants"],
  });

export type CreateTableInput = z.infer<typeof createTableSchema>;
export const updateTableSchema = tableFields.partial()
  .refine((value) => Object.keys(value).length > 0, {
    message: "Provide at least one field to update",
  });

export const tableIdParamsSchema = z.object({
  id: z.string().regex(/^[a-f0-9]{24}$/i, "Invalid table id"),
});

export const adminParticipantsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(1_000_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
  status: z.enum(["active", "withdrawn"]).optional(),
  search: z.string().trim().max(120).optional(),
});

export const drawIdParamsSchema = z.object({
  id: z.string().regex(/^[a-f0-9]{24}$/i, "Invalid draw id"),
});

export const userIdParamsSchema = z.object({
  id: z.string().regex(/^[a-f0-9]{24}$/i, "Invalid user id"),
});

const historyPage = z.coerce.number().int().min(1).max(1_000_000).default(1);
export const userHistoryQuerySchema = z.object({
  participationPage: historyPage,
  winsPage: historyPage,
});

export const listUsersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(1_000_000).optional(),
  pageSize: z.coerce.number().int().min(1).max(100).optional(),
  search: z.string().trim().max(120).optional(),
  role: z.enum(userRoles).optional(),
  status: z.enum(["active", "suspended"]).optional(),
  verification: z.enum(["verified", "unverified"]).optional(),
});

export const updateUserSchema = z.union([
  z.strictObject({ isActive: z.literal(false), suspensionReason: z.string().trim().min(3).max(240) }),
  z.strictObject({ isActive: z.literal(true) }),
  z.strictObject({ role: z.enum(userRoles) }),
]);

const jurisdictionList = z.array(z.string().trim().toUpperCase().regex(/^[A-Z]{2}$/))
  .max(250).transform((codes) => [...new Set(codes)]);

// No financial switches or transport credentials are writable, even by a super admin.
export const updateSettingsSchema = z.strictObject({
  platformName: z.string().trim().min(1).max(80),
  logoUrl: z.union([z.literal(""), z.url({ protocol: /^https$/ }).max(500)]),
  tagline: z.string().trim().max(240),
  announcement: z.string().trim().max(400),
  maintenanceMode: z.boolean(),
  allowSignups: z.boolean(),
  supportEmail: z.union([z.literal(""), z.email().max(254)]),
  emailSenderName: z.string().trim().min(1).max(80).regex(/^[^\r\n<>]+$/),
  emailReplyTo: z.union([z.literal(""), z.email().max(254)]),
  emailNotificationsEnabled: z.boolean(),
  inAppNotificationsEnabled: z.boolean(),
  requireEmailVerification: z.boolean(),
  requireVerifiedStaff: z.boolean(),
  minAge: z.number().int().min(18).max(99),
  jurisdictionsAllowed: jurisdictionList,
  jurisdictionsBlocked: jurisdictionList,
}).partial().refine((value) => Object.keys(value).length > 0, "Provide at least one field");

export type SettingsUpdate = z.infer<typeof updateSettingsSchema>;

export const cancelDrawSchema = z.object({
  reason: z.string().trim().min(3).max(240),
});

export const listAuditQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(1_000_000).optional(),
  pageSize: z.coerce.number().int().min(1).max(200).optional(),
  action: z.string().trim().max(80).optional(),
  entityType: z.string().trim().max(40).optional(),
  entityId: z.string().trim().max(80).optional(),
  actorId: userIdParamsSchema.shape.id.optional(),
  userId: userIdParamsSchema.shape.id.optional(),
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
});

export const broadcastNotificationSchema = z.object({
  title: z.string().trim().min(2).max(140),
  body: z.string().trim().min(2).max(600),
  href: z.string().trim().max(240).optional(),
});

export const listDrawsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional(),
  pageSize: z.coerce.number().int().min(1).max(100).optional(),
  status: z.string().trim().max(40).optional(),
});
