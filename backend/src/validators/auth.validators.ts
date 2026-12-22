import { z } from "zod";

export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(72, "Password must be at most 72 characters")
  .regex(/[A-Za-z]/, "Password must include a letter")
  .regex(/[0-9]/, "Password must include a number");

export const registerSchema = z
  .object({
    fullName: z.string().trim().min(2).max(120),
    username: z
      .string()
      .trim()
      .min(3)
      .max(40)
      .regex(/^[a-z0-9_.-]+$/i, "Username can contain letters, numbers, _ . -")
      .optional(),
    email: z.string().trim().email().max(254),
    mobileNumber: z
      .string()
      .trim()
      .regex(/^[0-9+\-\s()]{8,20}$/, "Enter a valid mobile number"),
    password: passwordSchema,
    confirmPassword: z.string(),
    termsAccepted: z.boolean(),
    ageConfirmed: z.literal(true, { error: "Confirm that you meet the minimum age" }),
    confirmedMinAge: z.number().int().min(18).max(99).optional(),
    jurisdiction: z.string().trim().toUpperCase().regex(/^[A-Z]{2}$/, "Select your country or region"),
  })
  .refine((value) => value.password === value.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  })
  .refine((value) => value.termsAccepted, {
    message: "You must accept the terms to continue",
    path: ["termsAccepted"],
  });

export const loginSchema = z.object({
  identifier: z.string().trim().min(3).max(254),
  password: z.string().min(1).max(72),
  rememberMe: z.boolean().optional().default(false),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email().max(254),
});

export const resetPasswordSchema = z
  .object({
    token: z.string().trim().min(16).max(128),
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((value) => value.password === value.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const verifyEmailSchema = z.object({
  token: z.string().trim().min(16).max(128),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1).max(72),
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((value) => value.password === value.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  username: z
    .string()
    .trim()
    .min(3)
    .max(40)
    .regex(/^[a-z0-9_.-]+$/i, "Username can contain letters, numbers, _ . -")
    .optional(),
  mobileNumber: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s()]{8,20}$/)
    .optional(),
  avatarColor: z.enum(["emerald", "violet", "gold", "slate", "sky"]).optional(),
  notificationPreferences: z
    .object({
      email: z.boolean().optional(),
      inApp: z.boolean().optional(),
    })
    .optional(),
});
