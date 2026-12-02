
import { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";
import Notification from "../models/Notification";

export const getNotifications = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const organizationId = req.user?.organizationId;

    if (!userId || !organizationId) {
      res.status(400).json({
        success: false,
        message: "User workspace information is missing"
      });
      return;
    }

    const notifications = await Notification.find({
      recipient: userId,
      organization: organizationId
    })
      .populate("actor", "name")
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    const unreadCount = await Notification.countDocuments({
      recipient: userId,
      organization: organizationId,
      isRead: false
    });

    res.status(200).json({
      success: true,
      count: notifications.length,
      unreadCount,
      data: notifications
    });
  } catch (error) {
    next(error);
  }
};

export const markNotificationAsRead = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const organizationId = req.user?.organizationId;
    const notificationId = Array.isArray(req.params.id)
      ? req.params.id[0]
      : req.params.id;

    if (!userId || !organizationId) {
      res.status(400).json({
        success: false,
        message: "User workspace information is missing"
      });
      return;
    }

    if (!mongoose.Types.ObjectId.isValid(notificationId)) {
      res.status(400).json({
        success: false,
        message: "Invalid notification ID"
      });
      return;
    }

    const notification = await Notification.findOneAndUpdate(
      {
        _id: notificationId,
        recipient: userId,
        organization: organizationId
      },
      {
        $set: { isRead: true }
      },
      {
        new: true
      }
    );

    if (!notification) {
      res.status(404).json({
        success: false,
        message: "Notification not found"
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Notification marked as read",
      data: notification
    });
  } catch (error) {
    next(error);
  }
};

export const markAllNotificationsAsRead = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const organizationId = req.user?.organizationId;

    if (!userId || !organizationId) {
      res.status(400).json({
        success: false,
        message: "User workspace information is missing"
      });
      return;
    }

    const result = await Notification.updateMany(
      {
        recipient: userId,
        organization: organizationId,
        isRead: false
      },
      {
        $set: { isRead: true }
      }
    );

    res.status(200).json({
      success: true,
      message: "All notifications marked as read",
      modifiedCount: result.modifiedCount
    });
  } catch (error) {
    next(error);
  }
};
