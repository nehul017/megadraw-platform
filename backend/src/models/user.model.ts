import { Schema, model, type InferSchemaType, type Types } from "mongoose";
import { userRoles } from "../types/user";

const userSchema = new Schema(
  {
    fullName: { type: String, required: true, trim: true, maxlength: 120 },
    username: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: 40,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    mobileNumber: { type: String, required: true, trim: true, maxlength: 20 },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: userRoles, default: "user", required: true },
    emailVerified: { type: Boolean, default: false, required: true },
    failedLoginAttempts: { type: Number, select: false, default: 0 },
    lockedUntil: { type: Date, select: false, default: null },
    termsAcceptedAt: { type: Date, required: true },
    lastLoginAt: { type: Date, default: null },
    lastLoginIp: { type: String, default: "", maxlength: 80 },
    isActive: { type: Boolean, default: true, required: true },
    suspendedAt: { type: Date, default: null },
    suspensionReason: { type: String, default: "", maxlength: 240 },
    avatarColor: {
      type: String,
      enum: ["emerald", "violet", "gold", "slate", "sky"],
      default: "emerald",
    },
    jurisdiction: { type: String, trim: true, default: "" },
    ageConfirmed: { type: Boolean, default: false },
    confirmedMinAge: { type: Number, default: null },
    notificationPreferences: {
      email: { type: Boolean, default: true },
      inApp: { type: Boolean, default: true },
    },
  },
  { timestamps: true },
);

userSchema.index({ role: 1, isActive: 1 });
userSchema.index({ createdAt: -1 });
userSchema.index({ username: 1 }, { unique: true, sparse: true });

export type UserDocument = InferSchemaType<typeof userSchema> & { _id: Types.ObjectId };

export const User = model("User", userSchema);
