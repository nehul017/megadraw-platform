import type { NextFunction, Request, Response } from "express";
import { ZodError, type ZodType } from "zod";
import { AppError } from "../utils/app-error";

type RequestSource = "body" | "query" | "params";

function formatIssues(error: ZodError) {
  return error.issues.map((issue) => ({
    path: issue.path.join("."),
    message: issue.message,
  }));
}

export function validate(schema: ZodType, source: RequestSource = "body") {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req[source]);

    if (!result.success) {
      next(new AppError("Validation failed", 400, formatIssues(result.error)));
      return;
    }

    req.validated = {
      ...req.validated,
      [source]: result.data,
    };

    next();
  };
}
