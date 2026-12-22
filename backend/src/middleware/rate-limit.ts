import { rateLimit } from "express-rate-limit";

export const generalRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { success: false, message: "Too many requests. Please try again later." },
});

function authLimit(limit: number, skipSuccessfulRequests = false) {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    skipSuccessfulRequests,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
      success: false,
      message: "Too many authentication attempts. Please try again later.",
    },
  });
}

export const authRateLimit = authLimit(20, true);
export const registrationRateLimit = authLimit(15);
export const passwordResetRateLimit = authLimit(5);
export const resendRateLimit = authLimit(5);
export const refreshRateLimit = authLimit(60, true);
