
import { Router } from "express";

import {
  createWarehouse,
  getAllWarehouses,
  getWarehouseById,
  updateWarehouse,
  deleteWarehouse
} from "../controllers/warehouse.controller";

import authMiddleware from "../middleware/auth.middleware";
import adminOnly from "../middleware/role.middleware";

const router = Router();

// All warehouse routes require login
router.use(authMiddleware);

// Staff and Admin can view warehouses
router.get("/", getAllWarehouses);
router.get("/:id", getWarehouseById);

// Only Admin can manage warehouses
router.post("/", adminOnly, createWarehouse);
router.put("/:id", adminOnly, updateWarehouse);
router.delete("/:id", adminOnly, deleteWarehouse);

export default router;
