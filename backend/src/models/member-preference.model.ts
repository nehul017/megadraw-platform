import { Schema, model } from "mongoose";

const memberPreferenceSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    photo: { type: String, maxlength: 56_000, default: null, select: false },
    // Only a trusted phone-verification service may set this, never a profile edit.
    verifiedMobileNumber: { type: String, maxlength: 20, default: null, select: false },
    hideContactDetails: { type: Boolean, default: true, required: true },
    reduceMotion: { type: Boolean, default: false, required: true },
    pausedUntil: { type: Date, default: null },
  },
  { timestamps: true },
);

export const MemberPreference = model("MemberPreference", memberPreferenceSchema);
