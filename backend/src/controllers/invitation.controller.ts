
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

    const { expiresInDays, maxUses } = req.body;

    const days = expiresInDays ?? 7;
    const uses = maxUses ?? 10;

    if (
      !Number.isInteger(days) ||
      days < 1 ||
      days > 90
    ) {
      return res.status(400).json({
        success: false,
        message: "Expiry must be between 1 and 90 days"
      });
    }

    if (
      !Number.isInteger(uses) ||
      uses < 1 ||
      uses > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Maximum uses must be between 1 and 100"
      });
    }

    // Generate a cryptographically secure invitation code
    const code = randomBytes(9)
      .toString("hex")
      .toUpperCase();

    const codeHash = hashCode(code);

    const expiresAt = new Date(
      Date.now() + days * 24 * 60 * 60 * 1000
    );

    const invitation = await Invitation.create({
      organization: req.user.organizationId,
      codeHash,
      createdBy: req.user.userId,
      expiresAt,
      maxUses: uses,
      usedCount: 0,
      revoked: false
    });

    // Plain code is returned only at creation
    return res.status(201).json({
      success: true,
      message: "Invitation code created successfully",
      data: {
        id: invitation._id,
        code,
        expiresAt: invitation.expiresAt,
        maxUses: invitation.maxUses,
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
