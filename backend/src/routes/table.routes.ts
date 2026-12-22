import { Router } from "express";
import {
  getTable,
  joinTableHandler,
  leaveTableHandler,
  listParticipants,
  listTables,
} from "../controllers/table.controller";
import { placeBidHandler } from "../controllers/finance.controller";
import { bidBodySchema, joinBodySchema } from "../validators/wallet.validators";
import { authenticate, optionalAuthenticate } from "../middleware/authenticate";
import { validate } from "../validators/validate";
import {
  listTablesQuerySchema,
  participantsQuerySchema,
  tableSlugSchema,
} from "../validators/table.validators";

export const tableRouter = Router();

tableRouter.get("/", validate(listTablesQuerySchema, "query"), listTables);
tableRouter.get(
  "/:slug",
  validate(tableSlugSchema, "params"),
  optionalAuthenticate,
  getTable,
);
tableRouter.get(
  "/:slug/participants",
  validate(tableSlugSchema, "params"),
  validate(participantsQuerySchema, "query"),
  listParticipants,
);
tableRouter.post(
  "/:slug/join",
  authenticate,
  validate(tableSlugSchema, "params"),
  validate(joinBodySchema),
  joinTableHandler,
);
tableRouter.post(
  "/:slug/bids",
  authenticate,
  validate(tableSlugSchema, "params"),
  validate(bidBodySchema),
  placeBidHandler,
);
tableRouter.post(
  "/:slug/leave",
  authenticate,
  validate(tableSlugSchema, "params"),
  leaveTableHandler,
);
