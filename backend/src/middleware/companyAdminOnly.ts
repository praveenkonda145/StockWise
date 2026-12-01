
import { Request, Response, NextFunction } from "express";
import Organization from "../models/Organization";

const companyAdminOnly = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: "Authentication required"
      });
      return;
    }

    if (req.user.role !== "admin") {
      res.status(403).json({
        success: false,
        message: "Admin permission required"
      });
      return;
    }

    if (!req.user.organizationId) {
      res.status(403).json({
        success: false,
        message: "You must belong to a company workspace"
      });
      return;
    }

    const organization = await Organization.findOne({
      _id: req.user.organizationId,
      type: "company",
      owner: req.user.userId
    });

    if (!organization) {
      res.status(403).json({
        success: false,
        message: "Only the company owner can manage invitations"
      });
      return;
    }

    next();
  } catch (error) {
    next(error);
  }
};

export default companyAdminOnly;
