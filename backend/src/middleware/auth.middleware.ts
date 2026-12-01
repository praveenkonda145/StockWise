
import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import User from "../models/User";

// Add authenticated user details to Express Request
declare global {
  namespace Express {
    interface Request {
      user?: {
        userId: string;
        role: "admin" | "staff";
        organizationId?: string;
      };
    }
  }
}

// JWT authentication middleware
const authMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const authHeader = req.headers.authorization;

  // Check whether token exists
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({
      success: false,
      message: "Access denied. Please login first."
    });
    return;
  }

  const token = authHeader.split(" ")[1];
  const jwtSecret = process.env.JWT_SECRET;

  if (!jwtSecret) {
    res.status(500).json({
      success: false,
      message: "Server authentication configuration error"
    });
    return;
  }

  // Verify JWT and extract user ID
  let decoded: jwt.JwtPayload;

  try {
    const verified = jwt.verify(token, jwtSecret);

    if (
      typeof verified === "string" ||
      typeof verified.userId !== "string"
    ) {
      res.status(401).json({
        success: false,
        message: "Invalid authentication token"
      });
      return;
    }

    decoded = verified;
  } catch {
    res.status(401).json({
      success: false,
      message: "Invalid or expired token"
    });
    return;
  }

  try {
    // Always load the latest user information from MongoDB
    const user = await User.findById(decoded.userId).select(
      "_id role organization"
    );

    if (!user) {
      res.status(401).json({
        success: false,
        message: "User account not found. Please login again."
      });
      return;
    }

    if (user.role !== "admin" && user.role !== "staff") {
      res.status(403).json({
        success: false,
        message: "Invalid user role"
      });
      return;
    }

    // Attach current database information to the request
    req.user = {
      userId: user._id.toString(),
      role: user.role,
      organizationId: user.organization
        ? user.organization.toString()
        : undefined
    };

    next();
  } catch (error) {
    next(error);
  }
};

export default authMiddleware;
