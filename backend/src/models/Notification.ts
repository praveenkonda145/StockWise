
import mongoose, { Schema } from "mongoose";

export interface INotification {
  recipient: mongoose.Types.ObjectId;
  organization: mongoose.Types.ObjectId;
  actor: mongoose.Types.ObjectId;
  type: "product_updated" | "warehouse_updated";
  message: string;
  resourceId: mongoose.Types.ObjectId;
  resourceName: string;
  isRead: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

const notificationSchema = new Schema<INotification>(
  {
    recipient: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    organization: {
      type: Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
      index: true
    },
    actor: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    type: {
      type: String,
      enum: ["product_updated", "warehouse_updated"],
      required: true
    },
    message: {
      type: String,
      required: true,
      trim: true
    },
    resourceId: {
      type: Schema.Types.ObjectId,
      required: true
    },
    resourceName: {
      type: String,
      required: true,
      trim: true
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true
    }
  },
  {
    timestamps: true
  }
);

notificationSchema.index({ recipient: 1, createdAt: -1 });

const Notification =
  mongoose.models.Notification ||
  mongoose.model<INotification>("Notification", notificationSchema);

export default Notification;
