
import { Router } from "express";

import authMiddleware from "../middleware/auth.middleware";

import {
  getNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead
} from "../controllers/notification.controller";

const router = Router();

// All notification routes require authentication.
router.use(authMiddleware);

// Get notifications for the logged-in user.
router.get("/", getNotifications);

// Mark all notifications as read.
// Keep this before the /:id route.
router.patch("/read-all", markAllNotificationsAsRead);

// Mark one notification as read.
router.patch("/:id/read", markNotificationAsRead);

export default router;
