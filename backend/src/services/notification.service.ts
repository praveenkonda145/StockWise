
import mongoose from "mongoose";
import Notification from "../models/Notification";
import Organization from "../models/Organization";
import User from "../models/User";

interface CreateOrganizationNotificationParams {
  organizationId: string;
  actorId: string;
  actorRole: "admin" | "staff";
  type: "product_updated" | "warehouse_updated";
  resourceId: string;
  resourceName: string;
}

export const createOrganizationNotification = async ({
  organizationId,
  actorId,
  actorRole,
  type,
  resourceId,
  resourceName
}: CreateOrganizationNotificationParams): Promise<void> => {
  // Only Admin actions generate company-wide notifications.
  if (actorRole !== "admin") {
    return;
  }

  // Validate IDs before querying MongoDB.
  if (
    !mongoose.Types.ObjectId.isValid(organizationId) ||
    !mongoose.Types.ObjectId.isValid(actorId) ||
    !mongoose.Types.ObjectId.isValid(resourceId)
  ) {
    return;
  }

  // Personal workspaces must not generate company notifications.
  const organization = await Organization.findById(organizationId)
    .select("_id type")
    .lean();

  if (!organization || organization.type !== "company") {
    return;
  }

  // Find every other member of this company.
  const recipients = await User.find({
    organization: organizationId,
    _id: { $ne: actorId }
  })
    .select("_id")
    .lean();

  if (recipients.length === 0) {
    return;
  }

  const actionLabel =
    type === "product_updated" ? "product" : "warehouse";

  const notifications = recipients.map((recipient) => ({
    recipient: recipient._id,
    organization: new mongoose.Types.ObjectId(organizationId),
    actor: new mongoose.Types.ObjectId(actorId),
    type,
    message: `An administrator updated ${actionLabel}: ${resourceName}`,
    resourceId: new mongoose.Types.ObjectId(resourceId),
    resourceName,
    isRead: false
  }));

  await Notification.insertMany(notifications);
};
