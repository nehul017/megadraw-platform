import { Router } from "express";
import { listWinners } from "../controllers/table.controller";
import { validate } from "../validators/validate";
import { winnersQuerySchema } from "../validators/table.validators";

export const winnerRouter = Router();

winnerRouter.get("/", validate(winnersQuerySchema, "query"), listWinners);
