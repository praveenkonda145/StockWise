import { Request, Response } from "express";
import { Types } from "mongoose";
import OpenAI from "openai";
import Product from "../models/Product";
import Warehouse from "../models/Warehouse";
import StockMovement from "../models/StockMovement";
import OrganizationMembership from "../models/OrganizationMembership";

import generateInventoryAnswer from "../services/ai.service";

export const chatWithStockWiseAI = async (
  req: Request,
  res: Response
) => {
  try {
    const organizationId = req.user?.organizationId;

    if (!organizationId) {
      return res.status(403).json({
        success: false,
        message: "You must belong to a workspace."
      });
    }

    const { question } = req.body;

    if (
      typeof question !== "string" ||
      !question.trim() ||
      question.trim().length > 2000
    ) {
      return res.status(400).json({
        success: false,
        message: "Enter a question between 1 and 2000 characters."
      });
    }

    // Fetch only this workspace's inventory.
    const [products, warehouses] = await Promise.all([
      Product.find({ organization: organizationId })
        .select("name sku category price quantity minimumStockLevel warehouse")
        .populate("warehouse", "name location")
        .lean(),

      Warehouse.find({ organization: organizationId })
        .select("name location capacity")
        .lean()
    ]);

    // Apply the same Staff membership-period restriction
    // used by the existing stock movement reports.
    const movementFilter: Record<string, any> = {
      organization: organizationId
    };

    if (req.user?.role !== "admin") {
      const memberships = await OrganizationMembership.find({
        user: req.user?.userId,
        organization: organizationId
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

// Calculate the exact 30-day demand window.
const thirtyDaysAgo = new Date();
thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

// Fetch recent movements and aggregate demand separately.
const [movements, demandAggregates] = await Promise.all([
  StockMovement.find(movementFilter)
    .select("product type quantity previousQuantity newQuantity createdAt")
    .populate("product", "name sku")
    .sort({ createdAt: -1 })
    .limit(20)
    .lean(),

StockMovement.aggregate([
  {
    $match: {
      ...movementFilter,
      organization: new Types.ObjectId(organizationId),
      type: "OUT",
      createdAt: { $gte: thirtyDaysAgo }
    }
  },
    {
      $group: {
        _id: "$product",
        totalUnitsOut: { $sum: "$quantity" },
        movementCount: { $sum: 1 }
      }
    }
  ])
]);

const demandByProduct = new Map<
  string,
  { totalUnitsOut: number; movementCount: number }
>();

for (const demand of demandAggregates as Array<{
  _id: unknown;
  totalUnitsOut: number;
  movementCount: number;
}>) {
  demandByProduct.set(String(demand._id), {
    totalUnitsOut: demand.totalUnitsOut,
    movementCount: demand.movementCount
  });
}

    const lowStockProducts = products.filter(
      (product) =>
        product.quantity > 0 &&
        product.quantity <= product.minimumStockLevel
    );

    const outOfStockProducts = products.filter(
      (product) => product.quantity <= 0
    );

const demandForecast = products.map((product) => {
  const productId = String(product._id);
  const demand = demandByProduct.get(productId);

  const totalUnitsOut = demand?.totalUnitsOut || 0;
  const averageDailyDemand = totalUnitsOut / 30;

  const estimatedDaysRemaining =
    averageDailyDemand > 0
      ? Math.floor(product.quantity / averageDailyDemand)
      : null;

  const suggestedReorderQuantity =
    Math.max(0, product.minimumStockLevel - product.quantity);

  return {
    productName: product.name,
    currentStock: product.quantity,
    minimumStockLevel: product.minimumStockLevel,
    totalUnitsOutLast30Days: totalUnitsOut,
    averageDailyDemand: Number(averageDailyDemand.toFixed(2)),
    estimatedDaysRemaining,
    suggestedReorderQuantity,
    hasDemandHistory: totalUnitsOut > 0
  };
});

    const totalStockQuantity = products.reduce(
      (total, product) => total + product.quantity,
      0
    );

    const totalStockValue = products.reduce(
      (total, product) => total + product.price * product.quantity,
      0
    );

    // Send only the information needed for inventory analysis.
    const inventoryContext = {
      summary: {
        totalProducts: products.length,
        totalWarehouses: warehouses.length,
        totalStockQuantity,
        totalStockValue,
        lowStockCount: lowStockProducts.length,
        outOfStockCount: outOfStockProducts.length
      },

      products: products.map((product) => ({
        name: product.name,
        sku: product.sku,
        category: product.category,
        price: product.price,
        quantity: product.quantity,
        minimumStockLevel: product.minimumStockLevel,
        warehouse: product.warehouse
          ? {
              name: (product.warehouse as any).name,
              location: (product.warehouse as any).location
            }
          : null
      })),

      warehouses: warehouses.map((warehouse) => ({
        name: warehouse.name,
        location: warehouse.location,
        capacity: warehouse.capacity
      })),

      lowStockProducts: lowStockProducts.map((product) => ({
        name: product.name,
        sku: product.sku,
        quantity: product.quantity,
        minimumStockLevel: product.minimumStockLevel
      })),

      outOfStockProducts: outOfStockProducts.map((product) => ({
        name: product.name,
        sku: product.sku
      })),
      demandForecast,

demandForecastNote:
  "Forecasts use authorized OUT movements from the 30 days before this request. Products without OUT movements have insufficient demand history.",

 recentStockMovements: movements.map((movement) => ({
  product:
    movement.product &&
    typeof movement.product === "object"
      ? (movement.product as any).name
      : "Unknown product",
  type: movement.type,
  quantity: movement.quantity,
  date: movement.createdAt
})),

movementHistoryNote:
  "The latest 20 authorized stock movements are included."
    };

    const answer = await generateInventoryAnswer({
      question: question.trim(),
      inventoryContext
    });

    return res.status(200).json({
      success: true,
      message: "StockWise AI response generated successfully.",
      data: {
        answer
      }
    });
} catch (error) {
  console.error("StockWise AI error:", error);

  if (error instanceof OpenAI.RateLimitError) {
    return res.status(429).json({
      success: false,
      message:
        "StockWise AI has temporarily reached its AI usage limit. Please try again later."
    });
  }

  return res.status(500).json({
    success: false,
    message: "Unable to generate an AI response. Please try again."
  });
}}
