
import { Router } from "express";

import {
  getInventoryReport,
  getLowStockReport,
  getStockMovementReport
} from "../controllers/report.controller";

import authMiddleware from "../middleware/auth.middleware";

const router = Router();

// All report routes require login
router.use(authMiddleware);

// Staff and Admin can view reports
router.get("/inventory", getInventoryReport);
router.get("/low-stock", getLowStockReport);
router.get("/stock-movements", getStockMovementReport);

export default router;
