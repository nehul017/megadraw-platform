import type { NextFunction, Request, Response } from "express";
import { AppError } from "../utils/app-error";
import type { ApiFailure } from "../types/api";

function isInvalidJson(error: unknown): boolean {
  return (
    error instanceof SyntaxError &&
    "status" in error &&
    (error as { status?: number }).status === 400
  );
}

export function errorHandler(
  error: unknown,
  _req: Request,
  res: Response<ApiFailure>,
  _next: NextFunction,
) {
  if (error instanceof AppError) {
    res.status(error.statusCode).json({
      success: false,
      message: error.message,
      ...(error.details === undefined ? {} : { errors: error.details }),
    });
    return;
  }

  if (isInvalidJson(error)) {
    res.status(400).json({
      success: false,
      message: "Invalid JSON",
    });
    return;
  }

  if (typeof error === "object" && error !== null) {
    if ("code" in error && error.code === 11000) {
      res.status(409).json({success:false,message:"This entry already exists."});
      return;
    }
    if ("status" in error && error.status === 413) {
      res.status(413).json({success:false,message:"Request body too large."});
      return;
    }
    if (error instanceof Error && ["CastError","ValidationError","ZodError"].includes(error.name)) {
      res.status(400).json({success:false,message:"Invalid request data."});
      return;
    }
  }
  console.error("Unhandled API failure", error instanceof Error ? error.name : "unknown");
  res.status(500).json({
    success: false,
    message: "Internal server error",
  });
}
