import { Router } from "express";
import {
  csrfToken,
  forgotPassword,
  login,
  logout,
  me,
  refresh,
  register,
  registrationPolicy,
  resendVerificationHandler,
  resetPasswordHandler,
  verifyEmailHandler,
} from "../controllers/auth.controller";
import { authenticate, optionalAuthenticate } from "../middleware/authenticate";
import {
  authRateLimit, passwordResetRateLimit, refreshRateLimit, registrationRateLimit, resendRateLimit,
} from "../middleware/rate-limit";
import { validate } from "../validators/validate";
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  verifyEmailSchema,
} from "../validators/auth.validators";

export const authRouter = Router();

authRouter.use((_req, res, next) => {
  res.set("Cache-Control", "private, no-store");
  next();
});
authRouter.get("/csrf", csrfToken);
authRouter.get("/signup-policy", registrationPolicy);
authRouter.post("/register", registrationRateLimit, validate(registerSchema), register);
authRouter.post("/login", authRateLimit, validate(loginSchema), login);
authRouter.post("/refresh", refreshRateLimit, refresh);
authRouter.post("/logout", optionalAuthenticate, logout);
authRouter.get("/me", authenticate, me);
authRouter.post(
  "/forgot-password",
  passwordResetRateLimit,
  validate(forgotPasswordSchema),
  forgotPassword,
);
authRouter.post(
  "/reset-password",
  authRateLimit,
  validate(resetPasswordSchema),
  resetPasswordHandler,
);
authRouter.post(
  "/verify-email",
  authRateLimit,
  validate(verifyEmailSchema),
  verifyEmailHandler,
);
authRouter.post("/resend-verification", authenticate, resendRateLimit, resendVerificationHandler);
