
import { Request, Response } from "express";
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

let movementFilter: any = {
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
    // No recorded membership means no transaction history.
    movementFilter._id = { $exists: false };
  }
}

const movements = await StockMovement.find(movementFilter)
  .populate("product", "name sku")
  .sort({ createdAt: -1 });

    const totalStockIn = movements
      .filter((movement) => movement.type === "IN")
      .reduce((total, movement) => total + movement.quantity, 0);

    const totalStockOut = movements
      .filter((movement) => movement.type === "OUT")
      .reduce((total, movement) => total + movement.quantity, 0);

    return res.status(200).json({
      success: true,
      message: "Stock movement report fetched successfully",
      data: {
        totalMovements: movements.length,
        totalStockIn,
        totalStockOut,
        movements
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
