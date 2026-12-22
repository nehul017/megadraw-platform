import { Router } from "express";
import { adminRouter } from "../admin.routes";
import { authRouter } from "../auth.routes";
import { drawRouter } from "../draw.routes";
import { healthRouter } from "../health.routes";
import { meRouter } from "../me.routes";
import { statsRouter } from "../stats.routes";
import { tableRouter } from "../table.routes";
import { winnerRouter } from "../winner.routes";
import { contentRouter } from "../content.routes";
import { supportRouter } from "../support.routes";
import { PlatformSettings } from "../../models/platform-settings.model";

export const v1Router = Router();

v1Router.use("/health", healthRouter);
v1Router.use("/content", contentRouter);
v1Router.use(async (req, res, next) => {
  const exempt = /^\/(?:admin|auth(?!\/register)|me\/sessions)(?:\/|$)/i;
  if (!exempt.test(req.path)) {
    if (await PlatformSettings.exists({ key: "singleton", maintenanceMode: true })) {
      res.status(503).json({success:false,message:"MegaDraw is undergoing maintenance. Please try again later."});
      return;
    }
  }
  next();
});
v1Router.use("/auth", authRouter);
v1Router.use("/support", supportRouter);
v1Router.use("/tables", tableRouter);
v1Router.use("/draws", drawRouter);
v1Router.use("/winners", winnerRouter);
v1Router.use("/stats", statsRouter);
v1Router.use("/me", meRouter);
v1Router.use("/admin", adminRouter);
