
import { Request, Response } from "express";
import User from "../models/User";
import Organization from "../models/Organization";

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

    // Fetch the user's current workspace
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
