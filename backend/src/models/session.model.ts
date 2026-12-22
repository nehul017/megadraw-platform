import { Schema, model, type InferSchemaType, type Types } from "mongoose";

const sessionSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    jti: { type: String, required: true, unique: true },
    refreshTokenHash: { type: String, required: true, select: false, unique: true, sparse: true },
    lastRefreshedAt: { type: Date, default: null },
    expiresAt: { type: Date, required: true },
    revokedAt: { type: Date, default: null },
    userAgent: { type: String, default: "", maxlength: 400 },
    ip: { type: String, default: "", maxlength: 80 },
    rememberMe: { type: Boolean, default: false },
  },
  { timestamps: true },
);

sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
sessionSchema.index({ userId: 1, revokedAt: 1 });

export type SessionDocument = InferSchemaType<typeof sessionSchema> & {
  _id: Types.ObjectId;
};

export const Session = model("Session", sessionSchema);
