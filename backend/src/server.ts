
import connectDB from "./config/db";
import "dotenv/config";
import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import helmet from "helmet";

import productRoutes from "./routes/product.routes";
import inventoryRoutes from "./routes/inventory.routes";
import authRoutes from "./routes/auth.routes";
import warehouseRoutes from "./routes/warehouse.routes";
import dashboardRoutes from "./routes/dashboard.routes";
import reportRoutes from "./routes/report.routes";
import invitationRoutes from "./routes/invitation.routes";
import notificationRoutes from "./routes/notification.routes";
import aiRoutes from "./routes/ai.routes";
import auditRoutes from "./routes/audit.routes";

const app = express();
app.set("trust proxy", 1);
// Security middleware
app.use(helmet());

// Middleware
app.use(cors());
app.use(express.json({ limit: "10kb" }));

// API routes
app.use("/api/products", productRoutes);
app.use("/api/inventory", inventoryRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/warehouses", warehouseRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/invitations", invitationRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/audit-logs", auditRoutes);

// Health check
app.get("/api/health", (_req, res) => {
  return res.status(200).json({
    success: true,
    message: "StockWise backend is running!"
  });
});

// Centralized error handling middleware
app.use(
  (
    error: any,
    _req: Request,
    res: Response,
    _next: NextFunction
  ) => {
    // Request body too large
    if (error.type === "entity.too.large" || error.status === 413) {
      return res.status(413).json({
        success: false,
        message: "Request body is too large. Maximum allowed size is 10 KB."
      });
    }

    // Invalid JSON
    if (
      error instanceof SyntaxError &&
      (error as any).status === 400 &&
      "body" in error
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid JSON request body"
      });
    }

    // Other unexpected errors
    console.error("Server error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error"
    });
  }
);

// Server configuration
const PORT = process.env.PORT || 5000;

// Start server
const startServer = async () => {
  try {
    await connectDB();

    app.listen(PORT, () => {
      console.log(`StockWise server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start StockWise server:", error);
    process.exit(1);
  }
};

startServer();
