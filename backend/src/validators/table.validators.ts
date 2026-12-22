import { z } from "zod";
import { tableStatuses } from "../models/table.model";

export const tableSlugSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(1)
    .max(80)
    .regex(/^[a-z0-9-]+$/, "Invalid table identifier"),
});

export const listTablesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional(),
  pageSize: z.coerce.number().int().min(1).max(48).optional(),
  status: z.enum(tableStatuses).optional(),
  featured: z.enum(["true", "false"]).transform((value) => value === "true").optional(),
  available: z.enum(["true", "false"]).transform((value) => value === "true").optional(),
  minCapacity: z.coerce.number().int().min(2).max(10000).optional(),
  maxCapacity: z.coerce.number().int().min(2).max(10000).optional(),
  search: z.string().trim().max(120).optional(),
  sort: z.enum(["soonest", "newest", "capacity"]).optional(),
});

export const winnersQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(48).optional(),
});

export const participantsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(200).optional(),
});
