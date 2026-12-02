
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
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 5, // Maximum 5 login attempts
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many login attempts. Please try again after 15 minutes."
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
