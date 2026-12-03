
import { Router } from "express";
import rateLimit from "express-rate-limit";

import {
  registerUser,
  loginUser,
  joinCompany
} from "../controllers/auth.controller";
import { getCurrentUser } from "../controllers/user.controller";
import {
  getCompanyMembers,
  removeCompanyMember
} from "../controllers/user.controller";
import companyAdminOnly from "../middleware/companyAdminOnly";
import authMiddleware from "../middleware/auth.middleware";
import adminOnly from "../middleware/role.middleware";

const router = Router();

// Login rate limiter
const loginLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 minutes
  limit: 5, // Allow 5 failed login attempts
  skipSuccessfulRequests: true, // Successful logins do not count
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many failed login attempts. Please try again after 5 minutes."
  }
});

// Public routes
router.post("/register", registerUser);
router.post("/login", loginLimiter, loginUser);

// Logged-in users
router.get("/me", authMiddleware, getCurrentUser);
router.post("/join-company", authMiddleware, joinCompany);

// Company Admin member management
router.get(
  "/members",
  authMiddleware,
  companyAdminOnly,
  getCompanyMembers
);

router.delete(
  "/members/:id",
  authMiddleware,
  companyAdminOnly,
  removeCompanyMember
);

// Admin-only test route
router.get("/admin-test", authMiddleware, adminOnly, (req, res) => {
  return res.status(200).json({
    success: true,
    message: "Welcome Admin! You have permission to access this route."
  });
});

export default router;
