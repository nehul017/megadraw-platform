import type { Request, Response } from "express";
import { env } from "../config/env";
import { getMongoConnectionStatus, type MongoConnectionStatus } from "../config/database";
import type { ApiSuccess } from "../types/api";

interface HealthData {
  status: "ok" | "degraded";
  api: "ok";
  server: "up";
  mongodb: MongoConnectionStatus;
  environment: typeof env.NODE_ENV;
}

export function getHealth(_req: Request, res: Response<ApiSuccess<HealthData>>) {
  const mongodb = getMongoConnectionStatus();
  const status = mongodb === "connected" ? "ok" : "degraded";

  res.status(status === "ok" ? 200 : 503).json({
    success: true,
    data: {
      status,
      api: "ok",
      server: "up",
      mongodb,
      environment: env.NODE_ENV,
    },
  });
}
