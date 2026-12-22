import type { Request, Response } from "express";
import type { ApiFailure } from "../types/api";

export function notFoundHandler(req: Request, res: Response<ApiFailure>) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}
