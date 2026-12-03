
import { Router } from "express";
import rateLimit from "express-rate-limit";

import authMiddleware from "../middleware/auth.middleware";
import { chatWithStockWiseAI } from "../controllers/ai.controller";

const router = Router();

// All AI requests require authentication.
router.use(authMiddleware);

// Limit AI usage to protect API costs.
const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many AI requests. Please try again after one minute."
  }
});

router.post("/chat", aiLimiter, chatWithStockWiseAI);

export default router;
