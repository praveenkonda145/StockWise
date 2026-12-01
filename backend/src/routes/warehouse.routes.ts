
import { Router } from "express";

import {
  createWarehouse,
  getAllWarehouses,
  getWarehouseById,
  updateWarehouse,
  deleteWarehouse
} from "../controllers/warehouse.controller";

import authMiddleware from "../middleware/auth.middleware";

const router = Router();

// All warehouse routes require login
router.use(authMiddleware);

// Staff and Admin can view warehouses
router.get("/", getAllWarehouses);
router.get("/:id", getWarehouseById);

// Staff and Admin can create warehouses
router.post("/", createWarehouse);

// Admin and warehouse creators can edit or delete warehouses
router.put("/:id", updateWarehouse);
router.delete("/:id", deleteWarehouse);

export default router;
