
import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { createHash } from "crypto";

import User from "../models/User";
import Organization from "../models/Organization";
import Invitation from "../models/Invitation";
import OrganizationMembership from "../models/OrganizationMembership";

// REGISTER USER
export const registerUser = async (
  req: Request,
  res: Response
) => {
  let createdUserId: string | undefined;
  let createdOrganizationId: string | undefined;
  let reservedInvitationId: string | undefined;


  try {
    const {
      name,
      email,
      password,
      workspaceType,
      workspaceName,
      invitationCode
    } = req.body;

    // Validate required fields
    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof email !== "string" ||
      !email.trim() ||
      typeof password !== "string" ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: "Name, email and password are required"
      });
    }

    // Validate registration mode
    if (
      workspaceType !== "personal" &&
      workspaceType !== "company" &&
      workspaceType !== "join"
    ) {
      return res.status(400).json({
        success: false,
        message: "Please select a valid registration option"
      });
    }

    const cleanName = name.trim();
    const cleanEmail = email.toLowerCase().trim();

    // Validate email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(cleanEmail)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid email"
      });
    }

    // Validate password
    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters"
      });
    }

    if (password.length > 128) {
      return res.status(400).json({
        success: false,
        message: "Password cannot exceed 128 characters"
      });
    }

    // Validate workspace name for company registration
    if (
      workspaceType === "company" &&
      (
        typeof workspaceName !== "string" ||
        !workspaceName.trim()
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Company workspace name is required"
      });
    }

    if (
      workspaceType === "company" &&
      workspaceName.trim().length > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Workspace name cannot exceed 100 characters"
      });
    }

    // Validate invitation code for joining a company
    if (
      workspaceType === "join" &&
      (
        typeof invitationCode !== "string" ||
        !invitationCode.trim()
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Invitation code is required"
      });
    }

    // Check existing user
    const existingUser = await User.findOne({
      email: cleanEmail
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Email already registered"
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    let user;
    let organization;

    // OPTION 1: JOIN EXISTING COMPANY
    if (workspaceType === "join") {
      const cleanCode = invitationCode.trim().toUpperCase();

      const codeHash = createHash("sha256")
        .update(cleanCode)
        .digest("hex");

// Atomically reserve one use of the invitation.
// Invitations remain reusable until an Admin revokes them.
const invitation = await Invitation.findOneAndUpdate(
  {
    codeHash,
    revoked: false
  },
  {
    $inc: { usedCount: 1 }
  },
  {
    new: true
  }
);

      if (!invitation) {
        return res.status(400).json({
          success: false,
          message: "Invalid or revoked invitation code"
        });
      }

      reservedInvitationId = invitation._id.toString();

      user = await User.create({
        name: cleanName,
        email: cleanEmail,
        password: hashedPassword,
        role: "staff",
        organization: invitation.organization
      });

      createdUserId = user._id.toString();

      // User creation succeeded; keep the invitation use
      reservedInvitationId = undefined;

      organization = await Organization.findById(
        invitation.organization
      ).select("name type");

      return res.status(201).json({
        success: true,
        message: "You have successfully joined the company",
        data: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          organization
        }
      });
    }

    // OPTION 2: CREATE PERSONAL OR COMPANY WORKSPACE

    // New workspace owners always become Admins
    user = await User.create({
      name: cleanName,
      email: cleanEmail,
      password: hashedPassword,
      role: "admin"
    });

    createdUserId = user._id.toString();

    const cleanWorkspaceName =
      workspaceType === "personal"
        ? `${cleanName}'s Workspace`
        : workspaceName.trim();

    organization = await Organization.create({
      name: cleanWorkspaceName,
      type: workspaceType,
      owner: user._id
    });

    createdOrganizationId = organization._id.toString();

    // Link the new Admin to the workspace
    user.organization = organization._id;
    await user.save();

    return res.status(201).json({
      success: true,
      message: "Workspace created successfully",
      data: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        organization: {
          id: organization._id,
          name: organization.name,
          type: organization.type
        }
      }
    });

  } catch (error: any) {
    // Roll back a reserved invitation if registration failed
    if (reservedInvitationId) {
      try {
        await Invitation.updateOne(
          { _id: reservedInvitationId, usedCount: { $gt: 0 } },
          { $inc: { usedCount: -1 } }
        );
      } catch (rollbackError) {
        console.error("Invitation rollback error:", rollbackError);
      }
    }

    // Clean up partially created workspace/user
    try {
      if (createdOrganizationId) {
        await Organization.findByIdAndDelete(
          createdOrganizationId
        );
      }

      if (createdUserId) {
        await User.findByIdAndDelete(createdUserId);
      }
    } catch (cleanupError) {
      console.error("Registration cleanup error:", cleanupError);
    }

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Email already registered"
      });
    }

    console.error("Registration error:", error);

    return res.status(500).json({
      success: false,
      message: "Registration failed"
    });
  }
};

// LOGIN USER
export const loginUser = async (
  req: Request,
  res: Response
) => {
  try {
    const { email, password } = req.body;

    // Validate required fields
    if (
      typeof email !== "string" ||
      !email.trim() ||
      typeof password !== "string" ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required"
      });
    }

    const cleanEmail = email.toLowerCase().trim();

    // Validate email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(cleanEmail)) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password"
      });
    }

    if (password.length > 128) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password"
      });
    }

    // Find user
    const user = await User.findOne({
      email: cleanEmail
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password"
      });
    }

    const now = new Date();

    // Check whether account is temporarily locked
    if (user.lockUntil && user.lockUntil > now) {
      const remainingSeconds = Math.ceil(
        (user.lockUntil.getTime() - now.getTime()) / 1000
      );

      return res.status(429).json({
        success: false,
        message: "Too many failed login attempts. Please try again later.",
        retryAfter: remainingSeconds
      });
    }

    // Reset expired lockout
    if (user.lockUntil && user.lockUntil <= now) {
      user.failedLoginAttempts = 0;
      user.lockUntil = undefined;
      await user.save();
    }

    // Verify password
    const isPasswordCorrect = await bcrypt.compare(
      password,
      user.password
    );

    if (!isPasswordCorrect) {
      user.failedLoginAttempts =
        (user.failedLoginAttempts || 0) + 1;

      // Lock account after 5 failed attempts
      if (user.failedLoginAttempts >= 5) {
        user.lockUntil = new Date(
          Date.now() + 5 * 60 * 1000
        );

        await user.save();

        return res.status(429).json({
          success: false,
          message: "Too many failed login attempts. Your account is locked for 5 minutes.",
          retryAfter: 300
        });
      }

      await user.save();

      return res.status(401).json({
        success: false,
        message: "Invalid email or password"
      });
    }

    // Reset failed attempts after successful login
    user.failedLoginAttempts = 0;
    user.lockUntil = undefined;
    await user.save();

    // Check JWT secret
    const jwtSecret = process.env.JWT_SECRET;

    if (!jwtSecret) {
      throw new Error("JWT_SECRET is missing");
    }

    // Get current workspace information
    const organization = user.organization
      ? await Organization.findById(user.organization).select(
          "name type"
        )
      : null;

    // Generate JWT
    const token = jwt.sign(
      {
        userId: user._id.toString()
      },
      jwtSecret,
      {
        expiresIn: "1d"
      }
    );

    return res.status(200).json({
      success: true,
      message: "Login successful",
      data: {
        token,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          organization
        }
      }
    });

  } catch (error) {
    console.error("Login error:", error);

    return res.status(500).json({
      success: false,
      message: "Login failed"
    });
  }
};

// JOIN COMPANY USING AN EXISTING ACCOUNT
export const joinCompany = async (
  req: Request,
  res: Response
) => {
  let reservedInvitationId: string | undefined;
  let createdMembershipId: string | undefined;

  try {
    const { invitationCode } = req.body;

    if (
      typeof invitationCode !== "string" ||
      !invitationCode.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Invitation code is required"
      });
    }

    const cleanCode = invitationCode.trim().toUpperCase();

    const codeHash = createHash("sha256")
      .update(cleanCode)
      .digest("hex");

    // Find the existing logged-in user.
    const user = await User.findById(req.user?.userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User account not found"
      });
    }

    // Prevent switching directly from another company.
    if (user.organization) {
      const currentWorkspace = await Organization.findById(
        user.organization
      ).select("type");

      if (currentWorkspace?.type === "company") {
        return res.status(409).json({
          success: false,
          message: "You already belong to a company workspace"
        });
      }
    }

// Atomically reserve one use of the invitation.
// Invitations remain reusable until an Admin revokes them.
const invitation = await Invitation.findOneAndUpdate(
  {
    codeHash,
    revoked: false
  },
  {
    $inc: { usedCount: 1 }
  },
  {
    new: true
  }
);

    if (!invitation) {
      return res.status(400).json({
        success: false,
        message: "Invalid or revoked invitation code"
      });
    }

    reservedInvitationId = invitation._id.toString();

    // Verify that the invitation points to a company workspace.
    const organization = await Organization.findOne({
      _id: invitation.organization,
      type: "company"
    }).select("name type");

    if (!organization) {
      await Invitation.updateOne(
        { _id: reservedInvitationId },
        { $inc: { usedCount: -1 } }
      );

      reservedInvitationId = undefined;

      return res.status(400).json({
        success: false,
        message: "This invitation does not belong to a valid company"
      });
    }

// Create a new company membership period.
const membership = await OrganizationMembership.create({
  user: user._id,
  organization: organization._id,
  joinedAt: new Date(),
  leftAt: null,
  status: "active"
});

createdMembershipId = membership._id.toString();

// Move the existing account into the company.
// Its Personal Workspace record is NOT deleted.
user.organization = organization._id;
user.role = "staff";

await user.save();

createdMembershipId = undefined;
reservedInvitationId = undefined;

    return res.status(200).json({
      success: true,
      message: "You have successfully joined the company",
      data: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        organization
      }
    });

  } catch (error) {
    // Remove the membership record if joining fails.
if (createdMembershipId) {
  try {
    await OrganizationMembership.deleteOne({
      _id: createdMembershipId
    });
  } catch (membershipRollbackError) {
    console.error(
      "Membership rollback error:",
      membershipRollbackError
    );
  }
}
    // Restore invitation usage if joining fails.
    if (reservedInvitationId) {
      try {
        await Invitation.updateOne(
          { _id: reservedInvitationId, usedCount: { $gt: 0 } },
          { $inc: { usedCount: -1 } }
        );
      } catch (rollbackError) {
        console.error("Invitation rollback error:", rollbackError);
      }
    }

    console.error("Join company error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to join company"
    });
  }
};
