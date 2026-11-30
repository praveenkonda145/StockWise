
import { Router } from "express";

import {
  stockIn,
  stockOut,
  getStockMovements
} from "../controllers/inventory.controller";

import authMiddleware from "../middleware/auth.middleware";

const router = Router();

// All inventory routes require authentication
router.use(authMiddleware);

// Staff and Admin permissions
router.post("/:id/stock-in", stockIn);
router.post("/:id/stock-out", stockOut);
router.get("/:id/movements", getStockMovements);

export default router;
