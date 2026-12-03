import { Request, Response } from "express";
import mongoose from "mongoose";
import AuditLog from "../models/AuditLog";

export const getAuditLogs = async (req: Request, res: Response) => {
  try {
    const organizationId = req.user?.organizationId;

    if (!organizationId) {
      return res.status(403).json({
        success: false,
        message: "You must belong to a workspace."
      });
    }

    const parsedLimit = Number(req.query.limit) || 25;
    const parsedSkip = Number(req.query.skip) || 0;

    const limit = Math.min(Math.max(parsedLimit, 1), 100);
    const skip = Math.max(parsedSkip, 0);

    const filter: Record<string, unknown> = {
      organization: new mongoose.Types.ObjectId(organizationId)
    };

    if (typeof req.query.action === "string" && req.query.action.trim()) {
      filter.action = req.query.action.trim();
    }

    if (
      typeof req.query.entityType === "string" &&
      req.query.entityType.trim()
    ) {
      filter.entityType = req.query.entityType.trim();
    }

    const [logs, total] = await Promise.all([
      AuditLog.find(filter)
        .populate("performedBy", "name email role")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      AuditLog.countDocuments(filter)
    ]);

    return res.status(200).json({
      success: true,
      count: logs.length,
      total,
      pagination: {
        limit,
        skip,
        hasMore: skip + logs.length < total
      },
      data: logs
    });
  } catch (error) {
    console.error("Get audit logs error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch audit logs"
    });
  }
};
