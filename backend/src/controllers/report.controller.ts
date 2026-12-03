
import { Request, Response } from "express";
import { Types } from "mongoose";
import Product from "../models/Product";
import StockMovement from "../models/StockMovement";
import OrganizationMembership from "../models/OrganizationMembership";

// 1. Inventory report
export const getInventoryReport = async (
  req: Request,
  res: Response
) => {
  try {
    if (!req.user?.organizationId) {
      return res.status(403).json({
        success: false,
        message: "You must belong to a workspace."
      });
    }

    const products = await Product.find({
      organization: req.user.organizationId
    })
      .populate("warehouse", "name location")
      .sort({ name: 1 });

    const totalProducts = products.length;

    const totalStockQuantity = products.reduce(
      (total, product) => total + product.quantity,
      0
    );

    const totalStockValue = products.reduce(
      (total, product) => total + product.price * product.quantity,
      0
    );

    return res.status(200).json({
      success: true,
      message: "Inventory report fetched successfully",
      data: {
        totalProducts,
        totalStockQuantity,
        totalStockValue,
        products
      }
    });
  } catch (error) {
    console.error("Inventory report error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch inventory report"
    });
  }
};

// 2. Low-stock report
export const getLowStockReport = async (
  req: Request,
  res: Response
) => {
  try {
    if (!req.user?.organizationId) {
      return res.status(403).json({
        success: false,
        message: "You must belong to a workspace."
      });
    }

    const products = await Product.find({
      organization: req.user.organizationId,
      quantity: { $gt: 0 },
      $expr: {
        $lte: ["$quantity", "$minimumStockLevel"]
      }
    })
      .populate("warehouse", "name location")
      .sort({ quantity: 1 });

    return res.status(200).json({
      success: true,
      message: "Low-stock report fetched successfully",
      count: products.length,
      data: products
    });
  } catch (error) {
    console.error("Low-stock report error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch low-stock report"
    });
  }
};

// 3. Stock movement report
export const getStockMovementReport = async (
  req: Request,
  res: Response
) => {
  try {
    if (!req.user?.organizationId) {
      return res.status(403).json({
        success: false,
        message: "You must belong to a workspace."
      });
    }

    // Pagination: 5 records initially, maximum 50 per request.
    const requestedLimit = Number.parseInt(
      String(req.query.limit ?? "5"),
      10
    );

    const requestedSkip = Number.parseInt(
      String(req.query.skip ?? "0"),
      10
    );

    const limit = Number.isFinite(requestedLimit)
      ? Math.min(50, Math.max(1, requestedLimit))
      : 5;

    const skip = Number.isFinite(requestedSkip)
      ? Math.max(0, requestedSkip)
      : 0;

    const movementFilter: any = {
      organization: req.user.organizationId
    };

    // Staff can only see transactions from their recorded
    // company membership periods.
    if (req.user.role !== "admin") {
      const memberships = await OrganizationMembership.find({
        user: req.user.userId,
        organization: req.user.organizationId
      })
        .select("joinedAt leftAt")
        .lean();

      const membershipDateFilters = memberships.map((membership) => ({
        createdAt: {
          $gte: membership.joinedAt,
          ...(membership.leftAt
            ? { $lte: membership.leftAt }
            : {})
        }
      }));

      if (membershipDateFilters.length > 0) {
        movementFilter.$or = membershipDateFilters;
      } else {
        movementFilter._id = { $exists: false };
      }
    }

    // Aggregation requires an ObjectId rather than a string.
    const aggregationFilter = {
      ...movementFilter,
      organization: new Types.ObjectId(req.user.organizationId)
    };

    // Fetch one page and calculate totals across all authorized movements.
    const [movements, totalMovements, movementTotals] =
      await Promise.all([
        StockMovement.find(movementFilter)
          .populate("product", "name sku")
          .sort({ createdAt: -1, _id: -1 })
          .skip(skip)
          .limit(limit),

        StockMovement.countDocuments(movementFilter),

        StockMovement.aggregate([
          { $match: aggregationFilter },
          {
            $group: {
              _id: "$type",
              totalQuantity: { $sum: "$quantity" }
            }
          }
        ])
      ]);

    const totalStockIn =
      movementTotals.find((item) => item._id === "IN")?.totalQuantity ?? 0;

    const totalStockOut =
      movementTotals.find((item) => item._id === "OUT")?.totalQuantity ?? 0;

    return res.status(200).json({
      success: true,
      message: "Stock movement report fetched successfully",
      data: {
        totalMovements,
        totalStockIn,
        totalStockOut,
        movements,
        pagination: {
          limit,
          skip,
          hasMore: skip + movements.length < totalMovements
        }
      }
    });
  } catch (error) {
    console.error("Stock movement report error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch stock movement report"
    });
  }
};
