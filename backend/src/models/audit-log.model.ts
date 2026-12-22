import { Schema, model, type InferSchemaType, type Types } from "mongoose";

const auditLogSchema = new Schema(
  {
    actorId: { type: Schema.Types.ObjectId, ref: "User", default: null, index: true },
    action: { type: String, required: true, trim: true, maxlength: 80, index: true },
    entityType: { type: String, required: true, trim: true, maxlength: 40 },
    entityId: { type: String, default: "", maxlength: 80 },
    metadata: { type: Schema.Types.Mixed, default: {} },
    ip: { type: String, default: "", maxlength: 80 },
    userAgent: { type: String, default: "", maxlength: 400 },
  },
  { timestamps: true },
);

auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ entityType: 1, entityId: 1, createdAt: -1 });

auditLogSchema.pre("save",function(){
  if (!this.isNew) throw new Error("Audit records are append-only");
});
auditLogSchema.pre(/^(?:updateOne|updateMany|replaceOne|findOneAndReplace|findOneAndUpdate|findOneAndDelete|deleteOne|deleteMany)$/,function(){
  throw new Error("Audit records are append-only");
});
auditLogSchema.pre("bulkWrite",function(){throw new Error("Audit records are append-only");});

export type AuditLogDocument = InferSchemaType<typeof auditLogSchema> & {
  _id: Types.ObjectId;
};

export const AuditLog = model("AuditLog", auditLogSchema);
