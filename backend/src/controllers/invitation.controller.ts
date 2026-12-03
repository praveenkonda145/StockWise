import { Request, Response } from "express";
import { randomBytes, createHash } from "crypto";

import Invitation from "../models/Invitation";

const hashCode = (code: string): string => {
  return createHash("sha256")
    .update(code)
    .digest("hex");
};

// CREATE INVITATION
export const createInvitation = async (
  req: Request,
  res: Response
) => {
  try {
    if (!req.user?.organizationId) {
      return res.status(400).json({
        success: false,
        message: "Company workspace not found"
      });
    }

    // Generate a cryptographically secure invitation code
    const code = randomBytes(9)
      .toString("hex")
      .toUpperCase();

    const codeHash = hashCode(code);

    const invitation = await Invitation.create({
      organization: req.user.organizationId,
      codeHash,
      createdBy: req.user.userId,
      expiresAt: null,
      maxUses: null,
      usedCount: 0,
      revoked: false
    });

    // Plain code is returned only at creation
    return res.status(201).json({
      success: true,
      message: "Unlimited invitation created successfully",
      data: {
        id: invitation._id,
        code,
        expiresAt: null,
        maxUses: null,
        usedCount: invitation.usedCount,
        revoked: invitation.revoked
      }
    });
  } catch (error) {
    console.error("Create invitation error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create invitation"
    });
  }
};

// GET COMPANY INVITATIONS
export const getInvitations = async (
  req: Request,
  res: Response
) => {
  try {
    if (!req.user?.organizationId) {
      return res.status(400).json({
        success: false,
        message: "Company workspace not found"
      });
    }

    const invitations = await Invitation.find({
      organization: req.user.organizationId
    })
      .select("-codeHash")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: invitations.length,
      data: invitations
    });
  } catch (error) {
    console.error("Get invitations error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch invitations"
    });
  }
};

// REVOKE INVITATION
export const revokeInvitation = async (
  req: Request,
  res: Response
) => {
  try {
    if (!req.user?.organizationId) {
      return res.status(400).json({
        success: false,
        message: "Company workspace not found"
      });
    }

    const { id } = req.params;

    const invitation = await Invitation.findOneAndUpdate(
      {
        _id: id,
        organization: req.user.organizationId,
        revoked: false
      },
      {
        revoked: true
      },
      {
        new: true
      }
    ).select("-codeHash");

    if (!invitation) {
      return res.status(404).json({
        success: false,
        message: "Invitation not found or already revoked"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Invitation revoked successfully",
      data: invitation
    });
  } catch (error) {
    console.error("Revoke invitation error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to revoke invitation"
    });
  }
};
// DELETE INVITATION PERMANENTLY
export const deleteInvitation = async (
  req: Request,
  res: Response
) => {
  try {
    if (!req.user?.organizationId) {
      return res.status(400).json({
        success: false,
        message: "Company workspace not found"
      });
    }

    const { id } = req.params;

    const invitation = await Invitation.findOneAndDelete({
      _id: id,
      organization: req.user.organizationId
    });

    if (!invitation) {
      return res.status(404).json({
        success: false,
        message: "Invitation not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Invitation deleted successfully"
    });
  } catch (error) {
    console.error("Delete invitation error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete invitation"
    });
  }
};