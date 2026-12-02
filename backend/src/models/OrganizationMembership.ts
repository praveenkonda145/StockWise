
import mongoose, { Schema, Types } from "mongoose";

export interface IOrganizationMembership {
  user: Types.ObjectId;
  organization: Types.ObjectId;
  joinedAt: Date;
  leftAt?: Date | null;
  status: "active" | "ended";
  createdAt?: Date;
  updatedAt?: Date;
}

const organizationMembershipSchema =
  new Schema<IOrganizationMembership>(
    {
      user: {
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

      joinedAt: {
        type: Date,
        required: true,
        default: Date.now
      },

      leftAt: {
        type: Date,
        default: null
      },

      status: {
        type: String,
        enum: ["active", "ended"],
        default: "active",
        required: true
      }
    },
    {
      timestamps: true
    }
  );

organizationMembershipSchema.index({
  user: 1,
  organization: 1,
  joinedAt: 1
});

const OrganizationMembership =
  mongoose.models.OrganizationMembership ||
  mongoose.model<IOrganizationMembership>(
    "OrganizationMembership",
    organizationMembershipSchema
  );

export default OrganizationMembership;
