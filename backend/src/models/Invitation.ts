import mongoose, { Schema } from "mongoose";

export interface IInvitation {
  organization: mongoose.Types.ObjectId;
  codeHash: string;
  createdBy: mongoose.Types.ObjectId;
  expiresAt?: Date | null;
  maxUses?: number | null;
  usedCount: number;
  revoked: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

const invitationSchema = new Schema<IInvitation>(
  {
    organization: {
      type: Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
      index: true
    },

    codeHash: {
      type: String,
      required: true,
      unique: true
    },

    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    // No expiry for invitations
    expiresAt: {
      type: Date,
      default: null
    },

    // No maximum usage limit
    maxUses: {
      type: Number,
      default: null
    },

    // Keep tracking how many people successfully use this invitation
    usedCount: {
      type: Number,
      min: 0,
      default: 0
    },

    revoked: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true
  }
);

const Invitation =
  mongoose.models.Invitation ||
  mongoose.model<IInvitation>("Invitation", invitationSchema);

export default Invitation;
