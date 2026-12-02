
import { Request, Response } from "express";
import mongoose from "mongoose";
import User from "../models/User";
import Organization from "../models/Organization";
import OrganizationMembership from "../models/OrganizationMembership";

// GET CURRENT USER
export const getCurrentUser = async (
  req: Request,
  res: Response
) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required"
      });
    }

    const user = await User.findById(req.user.userId).select(
      "-password"
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    const organization = user.organization
      ? await Organization.findById(user.organization).select(
          "name type"
        )
      : null;

    return res.status(200).json({
      success: true,
      message: "User details fetched successfully",
      data: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        organization
      }
    });
  } catch (error) {
    console.error("Get current user error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch user details"
    });
  }
};

// GET ALL MEMBERS OF THE COMPANY
export const getCompanyMembers = async (
  req: Request,
  res: Response
) => {
  try {
    if (!req.user?.organizationId) {
      return res.status(403).json({
        success: false,
        message: "You must belong to a company workspace"
      });
    }

    const organization = await Organization.findOne({
      _id: req.user.organizationId,
      type: "company",
      owner: req.user.userId
    });

    if (!organization) {
      return res.status(403).json({
        success: false,
        message: "Only the company owner can view members"
      });
    }

    const members = await User.find({
      organization: organization._id
    })
      .select("name email role createdAt")
      .sort({ role: 1, name: 1 });

    return res.status(200).json({
      success: true,
      count: members.length,
      data: members
    });
  } catch (error) {
    console.error("Get company members error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch company members"
    });
  }
};

// REMOVE A STAFF MEMBER FROM THE COMPANY
export const removeCompanyMember = async (
  req: Request,
  res: Response
) => {
  try {
    if (!req.user?.organizationId) {
      return res.status(403).json({
        success: false,
        message: "You must belong to a company workspace"
      });
    }

    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid member ID"
      });
    }

    const organization = await Organization.findOne({
      _id: req.user.organizationId,
      type: "company",
      owner: req.user.userId
    });

    if (!organization) {
      return res.status(403).json({
        success: false,
        message: "Only the company owner can remove members"
      });
    }

    const member = await User.findOne({
      _id: id,
      organization: organization._id,
      role: "staff"
    });

    if (!member) {
      return res.status(404).json({
        success: false,
        message: "Staff member not found in your company"
      });
    }

// Find the member's existing Personal Workspace, if any.
let personalWorkspace = await Organization.findOne({
  owner: member._id,
  type: "personal"
});

// Create a Personal Workspace if one does not exist.
if (!personalWorkspace) {
  personalWorkspace = await Organization.create({
    name: `${member.name}'s Workspace`,
    type: "personal",
    owner: member._id
  });
}

// Close the member's active company membership period.
const activeMembership = await OrganizationMembership.findOne({
  user: member._id,
  organization: organization._id,
  status: "active"
}).sort({ joinedAt: -1 });

if (activeMembership) {
  activeMembership.leftAt = new Date();
  activeMembership.status = "ended";
  await activeMembership.save();
}

// Move the member into their Personal Workspace.
member.organization = personalWorkspace._id;
member.role = "admin";

await member.save();

    return res.status(200).json({
      success: true,
      message: "Staff member removed from the company successfully"
    });
  } catch (error) {
    console.error("Remove company member error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to remove company member"
    });
  }
};
