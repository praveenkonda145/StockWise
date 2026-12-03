import mongoose from "mongoose";
import AuditLog from "../models/AuditLog";

interface CreateAuditLogInput {
  organizationId: string;
  userId: string;
  userRole: "admin" | "staff";
  action: string;
  entityType: string;
  entityId?: string;
  entityName: string;
  details?: Record<string, unknown>;
}

export const createAuditLog = async (
  input: CreateAuditLogInput
): Promise<void> => {
  try {
    if (
      !mongoose.isValidObjectId(input.organizationId) ||
      !mongoose.isValidObjectId(input.userId)
    ) {
      console.error("Audit log skipped: invalid organization or user ID");
      return;
    }

    await AuditLog.create({
      organization: input.organizationId,
      performedBy: input.userId,
      performedByRole: input.userRole,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      entityName: input.entityName,
      details: input.details || {}
    });
  } catch (error) {
    console.error("Failed to create audit log:", error);
  }
};
