import { Router } from "express";
import { releaseSuspendedSeat } from "../services/table.service";
import {
  adminDrawDetailHandler,
  auditLogsHandler,
  broadcastHandler,
  cancelDrawHandler,
  cancelTableHandler,
  closeRegistrationHandler,
  createTableHandler,
  dashboard,
  deleteTableHandler,
  executeDrawHandler,
  getSettings,
  securityOverview,
  getTableHandler,
  listDraws,
  listParticipantsHandler,
  listTablesHandler,
  listUsersHandler,
  openRegistrationHandler,
  publishDrawHandler,
  updateSettings,
  updateTableHandler,
  updateUserHandler,
  userDetailHandler,
  verifyDrawHandler,
} from "../controllers/admin.controller";
import { authenticate } from "../middleware/authenticate";
import {
  adminAllocateCredits, adminCompliance, adminConfirmTransfer, adminCryptoTransfers, adminLedger, adminPayoutDetail,
  adminPayouts, adminReconciliation, adminReverse, adminSettle, adminSimulateDeposit, adminTableBids,
  adminTableVersions, adminWalletOverview,
} from "../controllers/finance.controller";
import {
  allocateCreditsSchema, bidsQuerySchema, confirmTransferSchema, idParamsSchema, ledgerQuerySchema,
  reverseTransactionSchema, simulateDepositSchema,
} from "../validators/wallet.validators";
import {
  requireAdmin, requireWriteAdmin, requireAuditReader, requireOperations,
  requireSecurityReader, requireSuperAdmin, requireUserManager,
} from "../middleware/authorize";
import { validate } from "../validators/validate";
import { listTablesQuerySchema } from "../validators/table.validators";
import {
  adminParticipantsQuerySchema,
  broadcastNotificationSchema,
  cancelDrawSchema,
  createTableSchema,
  drawIdParamsSchema,
  listAuditQuerySchema,
  listDrawsQuerySchema,
  listUsersQuerySchema,
  tableIdParamsSchema,
  updateTableSchema,
  updateUserSchema,
  updateSettingsSchema,
  userHistoryQuerySchema,
  userIdParamsSchema,
} from "../validators/admin.validators";

export const adminRouter = Router();

adminRouter.use((_req, res, next) => {
  res.set("Cache-Control", "private, no-store");
  next();
}, authenticate, requireAdmin);

adminRouter.get("/access", (_req, res) => res.sendStatus(204));
adminRouter.get("/dashboard", dashboard);

// Support agents work in the separately authorized support queue.
adminRouter.use(requireOperations);

// Tables
adminRouter.get("/tables", validate(listTablesQuerySchema, "query"), listTablesHandler);
adminRouter.get(
  "/tables/:id/participants",
  requireUserManager,
  validate(tableIdParamsSchema, "params"),
  validate(adminParticipantsQuerySchema, "query"),
  listParticipantsHandler,
);
adminRouter.post(
  "/tables/:id/participants/:participantId/release",
  requireUserManager,
  validate(tableIdParamsSchema.extend({ participantId: tableIdParamsSchema.shape.id }), "params"),
  validate(cancelDrawSchema),
  async (req, res) => {
    const { id, participantId } = req.validated!.params as { id: string; participantId: string };
    const { reason } = req.validated!.body as { reason: string };
    const table = await releaseSuspendedSeat(req, id, { participantId, reason, actorId: req.user!.id });
    res.json({ success: true, data: { table } });
  },
);
adminRouter.post(
  "/tables/:id/cancel",
  requireWriteAdmin,
  validate(tableIdParamsSchema, "params"),
  validate(cancelDrawSchema),
  cancelTableHandler,
);
adminRouter.get(
  "/tables/:id",
  validate(tableIdParamsSchema, "params"),
  getTableHandler,
);
adminRouter.post("/tables", requireWriteAdmin, validate(createTableSchema), createTableHandler);
adminRouter.patch(
  "/tables/:id",
  requireWriteAdmin,
  validate(tableIdParamsSchema, "params"),
  validate(updateTableSchema),
  updateTableHandler,
);
adminRouter.delete(
  "/tables/:id",
  requireWriteAdmin,
  validate(tableIdParamsSchema, "params"),
  deleteTableHandler,
);
adminRouter.post(
  "/tables/:id/open",
  requireWriteAdmin,
  validate(tableIdParamsSchema, "params"),
  openRegistrationHandler,
);
adminRouter.post(
  "/tables/:id/close",
  requireWriteAdmin,
  validate(tableIdParamsSchema, "params"),
  closeRegistrationHandler,
);

adminRouter.get("/tables/:id/bids", validate(idParamsSchema, "params"), validate(bidsQuerySchema, "query"), adminTableBids);
adminRouter.get("/tables/:id/versions", validate(idParamsSchema, "params"), adminTableVersions);

// Draws
adminRouter.get("/draws", validate(listDrawsQuerySchema, "query"), listDraws);
adminRouter.get("/draws/:id", validate(drawIdParamsSchema, "params"), adminDrawDetailHandler);
adminRouter.post(
  "/draws/:id/verify",
  requireWriteAdmin,
  validate(drawIdParamsSchema, "params"),
  verifyDrawHandler,
);
adminRouter.post(
  "/draws/:id/execute",
  requireWriteAdmin,
  validate(drawIdParamsSchema, "params"),
  executeDrawHandler,
);
adminRouter.post(
  "/draws/:id/publish",
  requireWriteAdmin,
  validate(drawIdParamsSchema, "params"),
  publishDrawHandler,
);
adminRouter.post(
  "/draws/:id/cancel",
  requireWriteAdmin,
  validate(drawIdParamsSchema, "params"),
  validate(cancelDrawSchema),
  cancelDrawHandler,
);
adminRouter.get(
  "/draws/:id/verify",
  validate(drawIdParamsSchema, "params"),
  verifyDrawHandler,
);

// Users
adminRouter.get("/users", requireUserManager, validate(listUsersQuerySchema, "query"), listUsersHandler);
adminRouter.get(
  "/users/:id",
  requireUserManager,
  validate(userIdParamsSchema, "params"),
  validate(userHistoryQuerySchema, "query"),
  userDetailHandler,
);
adminRouter.patch(
  "/users/:id",
  requireUserManager,
  validate(userIdParamsSchema, "params"),
  validate(updateUserSchema),
  updateUserHandler,
);

// Audit
adminRouter.get("/audit-logs", requireAuditReader, validate(listAuditQuerySchema, "query"), auditLogsHandler);
adminRouter.get("/security", requireSecurityReader, securityOverview);

// Notifications
adminRouter.post(
  "/notifications/broadcast",
  requireWriteAdmin,
  validate(broadcastNotificationSchema),
  broadcastHandler,
);

// Settings
adminRouter.get("/settings", requireSuperAdmin, getSettings);
adminRouter.patch(
  "/settings",
  requireSuperAdmin,
  validate(updateSettingsSchema),
  updateSettings,
);

// Wallets, ledger and payouts (demo credits; real-money settlement is locked)
adminRouter.get("/wallets", requireUserManager, adminWalletOverview);
adminRouter.get("/wallets/reconciliation", requireUserManager, adminReconciliation);
adminRouter.post("/wallets/credits", requireSuperAdmin, validate(allocateCreditsSchema), adminAllocateCredits);
adminRouter.get("/transactions", requireUserManager, validate(ledgerQuerySchema, "query"), adminLedger);
adminRouter.post("/transactions/:id/reverse", requireSuperAdmin, validate(idParamsSchema, "params"),
  validate(reverseTransactionSchema), adminReverse);
adminRouter.get("/payouts", requireUserManager, adminPayouts);
adminRouter.get("/payouts/draws/:id", requireUserManager, validate(idParamsSchema, "params"), adminPayoutDetail);
adminRouter.post("/payouts/draws/:id/settle", requireWriteAdmin, validate(idParamsSchema, "params"), adminSettle);
adminRouter.get("/compliance", requireUserManager, adminCompliance);
adminRouter.get("/crypto/transfers", requireUserManager, adminCryptoTransfers);
adminRouter.post("/crypto/simulate-deposit", requireSuperAdmin, validate(simulateDepositSchema), adminSimulateDeposit);
adminRouter.post("/crypto/transfers/:id/confirm", requireSuperAdmin, validate(idParamsSchema, "params"),
  validate(confirmTransferSchema), adminConfirmTransfer);
