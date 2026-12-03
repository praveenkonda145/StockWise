import mongoose, { Schema, Types } from "mongoose";

export interface IAuditLog {
  organization: Types.ObjectId;
  performedBy: Types.ObjectId;
  performedByRole: "admin" | "staff";
  action: string;
  entityType: string;
  entityId?: Types.ObjectId;
  entityName: string;
  details?: Record<string, unknown>;
  createdAt?: Date;
}

const auditLogSchema = new Schema<IAuditLog>(
  {
    organization: {
      type: Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
      index: true
    },
    performedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    performedByRole: {
      type: String,
      enum: ["admin", "staff"],
      required: true
    },
    action: {
      type: String,
      required: true,
      trim: true
    },
    entityType: {
      type: String,
      required: true,
      trim: true
    },
    entityId: {
      type: Schema.Types.ObjectId,
      default: null
    },
    entityName: {
      type: String,
      required: true,
      trim: true
    },
    details: {
      type: Schema.Types.Mixed,
      default: {}
    }
  },
  {
    timestamps: { createdAt: true, updatedAt: false }
  }
);

auditLogSchema.index({ organization: 1, createdAt: -1 });

const AuditLog =
  mongoose.models.AuditLog ||
  mongoose.model<IAuditLog>("AuditLog", auditLogSchema);

export default AuditLog;
