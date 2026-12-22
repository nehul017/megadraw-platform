import { Schema, model } from "mongoose";

// One current link per account per purpose. TTL is cleanup, never authorization.
function linkSchema() {
  const schema = new Schema({
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    tokenHash: { type: String, required: true, unique: true, select: false },
    expiresAt: { type: Date, required: true },
  }, { timestamps: true });
  schema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
  return schema;
}

export const EmailVerificationToken = model("EmailVerificationToken", linkSchema(), "email_verification_tokens");
export const PasswordResetToken = model("PasswordResetToken", linkSchema(), "password_reset_tokens");
