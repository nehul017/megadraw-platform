import { z } from "zod";
import { ledgerTypes } from "../models/ledger-transaction.model";

const creditAmount = z.string().trim().regex(/^\d{1,7}(?:\.\d{1,2})?$/, "Use up to two decimal places");
const objectId = z.string().regex(/^[a-f0-9]{24}$/i, "Invalid id");
export const idempotencyKey = z.string().trim().min(8).max(100).regex(/^[A-Za-z0-9_-]+$/, "Invalid idempotency key");

export const joinBodySchema = z.strictObject({
  bidAmount: creditAmount.optional(),
  idempotencyKey: idempotencyKey.optional(),
}).optional();

export const bidBodySchema = z.strictObject({
  amount: creditAmount,
  idempotencyKey,
});

const page = z.coerce.number().int().min(1).max(1_000_000).optional();

export const myTransactionsQuerySchema = z.object({
  page,
  pageSize: z.coerce.number().int().min(1).max(100).optional(),
  kind: z.enum(["internal", "crypto"]).optional(),
  type: z.enum(ledgerTypes).optional(),
});

export const ledgerQuerySchema = myTransactionsQuerySchema.extend({
  userId: objectId.optional(),
  tableId: objectId.optional(),
  state: z.enum(["pending", "committed", "failed"]).optional(),
});

export const allocateCreditsSchema = z.strictObject({
  userId: objectId,
  amount: creditAmount,
  reason: z.string().trim().min(3).max(200),
  idempotencyKey,
});

export const reverseTransactionSchema = z.strictObject({
  reason: z.string().trim().min(3).max(200),
});

export const simulateDepositSchema = z.strictObject({
  userId: objectId,
  asset: z.string().regex(/^[A-Z0-9]{2,10}:[a-z0-9-]{2,30}$/),
  amount: z.string().trim().regex(/^\d{1,12}(?:\.\d{1,18})?$/),
});

export const confirmTransferSchema = z.strictObject({
  confirmations: z.number().int().min(1).max(1000),
});

export const idParamsSchema = z.object({ id: objectId });
export const bidsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(1_000_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
