import { Router } from "express";
import {
  dashboard,
  myParticipation,
  myResults,
} from "../controllers/table.controller";
import {
  activityFeed,
  changePassword,
  getMe,
  getPreferences,
  listSessions,
  pauseParticipation,
  revokeOtherSessions,
  updatePreferences,
  updateProfile,
} from "../controllers/user.controller";
import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "../controllers/notification.controller";
import { authenticate } from "../middleware/authenticate";
import { validate } from "../validators/validate";
import { pauseSchema, preferencesSchema } from "../validators/member.validators";
import {
  changePasswordSchema,
  updateProfileSchema,
} from "../validators/auth.validators";
import { z } from "zod";
import { claimDemoCredits, myAllocations, myBids, myTransactions, myWallets } from "../controllers/finance.controller";
import { myTransactionsQuerySchema } from "../validators/wallet.validators";

export const meRouter = Router();

meRouter.use(authenticate);
meRouter.get("/", getMe);
meRouter.get("/dashboard", dashboard);
meRouter.get("/participation", myParticipation);
meRouter.get("/results", myResults);
meRouter.get("/activity", validate(z.object({
  page: z.coerce.number().int().min(1).max(100_000).optional(),
}), "query"), activityFeed);
meRouter.get("/preferences", getPreferences);
meRouter.patch("/preferences", validate(preferencesSchema), updatePreferences);
meRouter.post("/self-exclusion", validate(pauseSchema), pauseParticipation);
meRouter.get("/sessions", listSessions);
meRouter.post("/sessions/revoke-others", revokeOtherSessions);
meRouter.patch("/profile", validate(updateProfileSchema), updateProfile);
meRouter.patch("/password", validate(changePasswordSchema), changePassword);

// notifications
meRouter.get("/notifications", listNotifications);
meRouter.patch(
  "/notifications/:id/read",
  validate(z.object({ id: z.string().min(1).max(40) }), "params"),
  markNotificationRead,
);
meRouter.patch("/notifications/read-all", markAllNotificationsRead);

// wallets (internal credits and crypto are separate accounts and ledgers)
meRouter.get("/wallets", myWallets);
meRouter.post("/wallets/internal/demo-grant", claimDemoCredits);
meRouter.get("/transactions", validate(myTransactionsQuerySchema, "query"), myTransactions);
meRouter.get("/bids", myBids);
meRouter.get("/allocations", myAllocations);
