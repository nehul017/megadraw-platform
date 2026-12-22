import { Router } from "express";
import {
  drawDetail,
  drawVerify,
  listHistory,
  listUpcoming,
} from "../controllers/draw.controller";
import { validate } from "../validators/validate";
import { drawIdParamsSchema } from "../validators/admin.validators";
import { winnersQuerySchema } from "../validators/table.validators";

export const drawRouter = Router();

drawRouter.get("/upcoming", validate(winnersQuerySchema, "query"), listUpcoming);
drawRouter.get("/history", validate(winnersQuerySchema, "query"), listHistory);
drawRouter.get("/:id", validate(drawIdParamsSchema, "params"), drawDetail);
drawRouter.get("/:id/verify", validate(drawIdParamsSchema, "params"), drawVerify);
