
import { Router } from "express";

import {
  createProduct,
  getProducts,
  getProductById,
  updateProduct,
  deleteProduct
} from "../controllers/product.controller";

import authMiddleware from "../middleware/auth.middleware";
import adminOnly from "../middleware/role.middleware";

const router = Router();

// All routes require login
router.use(authMiddleware);

// Staff and Admin permissions
router.post("/", createProduct);
router.get("/", getProducts);
router.get("/:id", getProductById);
router.put("/:id", updateProduct);

// Admin only
router.delete("/:id", adminOnly, deleteProduct);

export default router;
