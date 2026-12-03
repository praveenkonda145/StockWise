
import { Request, Response } from "express";
import mongoose from "mongoose";
import Product from "../models/Product";
import Warehouse from "../models/Warehouse";
import { createOrganizationNotification } from "../services/notification.service";
import { createAuditLog } from "../services/audit.service";

// Check whether the user belongs to a workspace
const getOrganizationId = (req: Request): string | null => {
  return req.user?.organizationId || null;
};

// CREATE PRODUCT
export const createProduct = async (req: Request, res: Response) => {
  try {
    const organizationId = getOrganizationId(req);

    if (!organizationId) {
      return res.status(403).json({
        success: false,
        message: "You must belong to a workspace to manage products."
      });
    }

    const {
      name,
      sku,
      description,
      category,
      price,
      quantity,
      minimumStockLevel,
      warehouse
    } = req.body;

    if (!name || !sku || !category || price === undefined) {
      return res.status(400).json({
        success: false,
        message: "Name, SKU, category and price are required."
      });
    }

    // Ensure assigned warehouse belongs to this workspace
    if (warehouse) {
      if (!mongoose.isValidObjectId(warehouse)) {
        return res.status(400).json({
          success: false,
          message: "Invalid warehouse ID."
        });
      }

      const existingWarehouse = await Warehouse.findOne({
        _id: warehouse,
        organization: organizationId
      });

      if (!existingWarehouse) {
        return res.status(400).json({
          success: false,
          message: "Warehouse not found in your workspace."
        });
      }
    }

    const product = await Product.create({
      name,
      sku,
      description,
      category,
      price,
      quantity,
      minimumStockLevel,
      warehouse,
      organization: organizationId
    });
    await createAuditLog({
      organizationId,
      userId: req.user!.userId,
      userRole: req.user!.role,
      action: "product_created",
      entityType: "product",
      entityId: product._id.toString(),
      entityName: product.name,
      details: {
        sku: product.sku,
        category: product.category,
        quantity: product.quantity
      }
    });

    return res.status(201).json({
      success: true,
      message: "Product created successfully",
      data: product
    });
  } catch (error: any) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "A product with this SKU already exists in your workspace."
      });
    }

    if (
      error.name === "ValidationError" ||
      error.name === "CastError"
    ) {
      return res.status(400).json({
        success: false,
        message: error.message
      });
    }

    return res.status(500).json({
      success: false,
      message: error.message || "Failed to create product"
    });
  }
};

// GET ALL PRODUCTS
export const getProducts = async (req: Request, res: Response) => {
  try {
    const organizationId = getOrganizationId(req);

    if (!organizationId) {
      return res.status(403).json({
        success: false,
        message: "You must belong to a workspace."
      });
    }

    const products = await Product.find({
      organization: organizationId
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: products.length,
      data: products
    });
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch products"
    });
  }
};

// GET PRODUCT BY ID
export const getProductById = async (req: Request, res: Response) => {
  try {
    const organizationId = getOrganizationId(req);

    if (!organizationId) {
      return res.status(403).json({
        success: false,
        message: "You must belong to a workspace."
      });
    }

    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID"
      });
    }

    const product = await Product.findOne({
      _id: id,
      organization: organizationId
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found"
      });
    }

    return res.status(200).json({
      success: true,
      data: product
    });
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch product"
    });
  }
};

// UPDATE PRODUCT
export const updateProduct = async (req: Request, res: Response) => {
  try {
    const organizationId = getOrganizationId(req);

    if (!organizationId) {
      return res.status(403).json({
        success: false,
        message: "You must belong to a workspace."
      });
    }

    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID"
      });
    }

    // Prevent direct stock quantity changes
    if (req.body.quantity !== undefined) {
      return res.status(400).json({
        success: false,
        message:
          "Stock quantity cannot be updated directly. Use Stock IN or Stock OUT instead."
      });
    }

    // Only product details can be updated here
    const allowedFields = [
      "name",
      "sku",
      "description",
      "category",
      "price",
      "minimumStockLevel",
      "warehouse"
    ];

    const updates: Record<string, unknown> = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "Provide at least one valid field to update."
      });
    }

    // Validate new warehouse assignment
    if (updates.warehouse) {
      if (!mongoose.isValidObjectId(updates.warehouse)) {
        return res.status(400).json({
          success: false,
          message: "Invalid warehouse ID."
        });
      }

      const existingWarehouse = await Warehouse.findOne({
        _id: updates.warehouse,
        organization: organizationId
      });

      if (!existingWarehouse) {
        return res.status(400).json({
          success: false,
          message: "Warehouse not found in your workspace."
        });
      }
    }

    const product = await Product.findOneAndUpdate(
      {
        _id: id,
        organization: organizationId
      },
      updates,
      {
        new: true,
        runValidators: true
      }
    );

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found"
      });
    }
    // Notify other company members after a successful Admin update.
if (req.user?.role === "admin") {
  try {
    await createOrganizationNotification({
      organizationId,
      actorId: req.user.userId,
      actorRole: req.user.role,
      type: "product_updated",
      resourceId: product._id.toString(),
      resourceName: product.name
    });
  } catch (notificationError) {
    console.error(
      "Failed to create product update notifications:",
      notificationError
    );
  }
}
await createAuditLog({
  organizationId,
  userId: req.user!.userId,
  userRole: req.user!.role,
  action: "product_updated",
  entityType: "product",
  entityId: product._id.toString(),
  entityName: product.name,
  details: {
    updatedFields: Object.keys(updates)
  }
});
    return res.status(200).json({
      success: true,
      message: "Product updated successfully",
      data: product
    });
  } catch (error: any) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "A product with this SKU already exists in your workspace."
      });
    }

    if (
      error.name === "ValidationError" ||
      error.name === "CastError"
    ) {
      return res.status(400).json({
        success: false,
        message: error.message
      });
    }

    return res.status(500).json({
      success: false,
      message: error.message || "Failed to update product"
    });
  }
};

// DELETE PRODUCT
export const deleteProduct = async (req: Request, res: Response) => {
  try {
    const organizationId = getOrganizationId(req);

    if (!organizationId) {
      return res.status(403).json({
        success: false,
        message: "You must belong to a workspace."
      });
    }

    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID"
      });
    }

    const product = await Product.findOneAndDelete({
      _id: id,
      organization: organizationId
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found"
      });
    }
await createAuditLog({
  organizationId,
  userId: req.user!.userId,
  userRole: req.user!.role,
  action: "product_deleted",
  entityType: "product",
  entityId: product._id.toString(),
  entityName: product.name,
  details: {
    sku: product.sku,
    category: product.category
  }
});
    return res.status(200).json({
      success: true,
      message: "Product deleted successfully"
    });
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to delete product"
    });
  }
};
