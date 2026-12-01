
import mongoose, { Schema } from "mongoose";

export interface IInvitation {
  organization: mongoose.Types.ObjectId;
  codeHash: string;
  createdBy: mongoose.Types.ObjectId;
  expiresAt: Date;
  maxUses: number;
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

    expiresAt: {
      type: Date,
      required: true
    },

    maxUses: {
      type: Number,
      required: true,
      min: 1,
      default: 10
    },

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
