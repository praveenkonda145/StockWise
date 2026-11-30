
import { Router } from "express";
import { getDashboardStats } from "../controllers/dashboard.controller";
import authMiddleware from "../middleware/auth.middleware";

const router = Router();

// All dashboard routes require login
router.use(authMiddleware);

// Staff and Admin can view dashboard statistics
router.get("/stats", getDashboardStats);

export default router;
