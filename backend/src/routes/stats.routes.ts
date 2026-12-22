import { Router } from "express";
import { getStats } from "../controllers/table.controller";

export const statsRouter = Router();

statsRouter.get("/", getStats);
