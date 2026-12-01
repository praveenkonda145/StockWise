
import { Request, Response } from "express";
import mongoose from "mongoose";

import Product from "../models/Product";
import Warehouse from "../models/Warehouse";
import StockMovement from "../models/StockMovement";

// GET dashboard statistics
export const getDashboardStats = async (req: Request, res: Response) => {
  try {
    if (!req.user?.organizationId) {
      return res.status(403).json({
        success: false,
        message: "You must belong to a workspace."
      });
    }

const organizationId = new mongoose.Types.ObjectId(
  req.user.organizationId
);

    const [
      totalProducts,
      totalWarehouses,
      stockResult,
      lowStockProducts,
      outOfStockProducts,
      recentMovements
    ] = await Promise.all([
      // Total products in this workspace
      Product.countDocuments({
        organization: organizationId
      }),

      // Total warehouses in this workspace
      Warehouse.countDocuments({
        organization: organizationId
      }),

      // Total stock quantity in this workspace
      Product.aggregate([
        {
          $match: {
            organization: organizationId
          }
        },
        {
          $group: {
            _id: null,
            total: { $sum: "$quantity" }
          }
        }
      ]),

      // Low-stock products in this workspace
      Product.countDocuments({
        organization: organizationId,
        quantity: { $gt: 0 },
        $expr: {
          $lte: ["$quantity", "$minimumStockLevel"]
        }
      }),

      // Out-of-stock products in this workspace
      Product.countDocuments({
        organization: organizationId,
        quantity: { $lte: 0 }
      }),

      // Recent stock movements in this workspace
      StockMovement.find({
        organization: organizationId
      })
        .populate("product", "name sku")
        .sort({ createdAt: -1 })
        .limit(5)
    ]);

    const totalStockQuantity = stockResult[0]?.total ?? 0;

    return res.status(200).json({
      success: true,
      message: "Dashboard statistics fetched successfully",
      data: {
        totalProducts,
        totalWarehouses,
        totalStockQuantity,
        lowStockProducts,
        outOfStockProducts,
        recentMovements
      }
    });
  } catch (error) {
    console.error("Dashboard statistics error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch dashboard statistics"
    });
  }
};
