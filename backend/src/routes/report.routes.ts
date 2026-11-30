
import { Router } from "express";

import {
  getInventoryReport,
  getLowStockReport,
  getStockMovementReport
} from "../controllers/report.controller";

const router = Router();

// Inventory report
router.get("/inventory", getInventoryReport);

// Low-stock report
router.get("/low-stock", getLowStockReport);

// Stock movement report
router.get("/stock-movements", getStockMovementReport);

export default router;
