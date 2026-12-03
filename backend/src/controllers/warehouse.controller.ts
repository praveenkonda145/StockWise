
import { Request, Response } from "express";
import mongoose from "mongoose";
import Warehouse from "../models/Warehouse";
import { createOrganizationNotification } from "../services/notification.service";
import { createAuditLog } from "../services/audit.service";
// CREATE warehouse
export const createWarehouse = async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required"
      });
    }

    const organizationId = req.user.organizationId;

    if (!organizationId) {
      return res.status(403).json({
        success: false,
        message: "You must belong to a workspace to create warehouses."
      });
    }

    const { name, location, capacity } = req.body;

    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof location !== "string" ||
      !location.trim() ||
      capacity === undefined ||
      capacity === null
    ) {
      return res.status(400).json({
        success: false,
        message: "Name, location and capacity are required"
      });
    }

    if (
      typeof capacity !== "number" ||
      !Number.isFinite(capacity) ||
      capacity < 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Capacity must be a valid number greater than or equal to 0"
      });
    }

const warehouse = await Warehouse.create({
  name: name.trim(),
  location: location.trim(),
  capacity,
  createdBy: req.user.userId,
  organization: organizationId
});

// CREATE AUDIT LOG
await createAuditLog({
  organizationId,
  userId: req.user.userId,
  userRole: req.user.role,
  action: "warehouse_created",
  entityType: "warehouse",
  entityId: warehouse._id.toString(),
  entityName: warehouse.name,
  details: {
    location: warehouse.location,
    capacity: warehouse.capacity
  }
});

return res.status(201).json({
  success: true,
  message: "Warehouse created successfully",
  data: warehouse
});
  } catch (error) {
    console.error("Create warehouse error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create warehouse"
    });
  }
};

// GET all warehouses in user's workspace
export const getAllWarehouses = async (req: Request, res: Response) => {
  try {
    if (!req.user?.organizationId) {
      return res.status(403).json({
        success: false,
        message: "You must belong to a workspace."
      });
    }

    const warehouses = await Warehouse.find({
      organization: req.user.organizationId
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: warehouses.length,
      data: warehouses
    });
  } catch (error) {
    console.error("Get warehouses error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch warehouses"
    });
  }
};

// GET warehouse by ID within user's workspace
export const getWarehouseById = async (req: Request, res: Response) => {
  try {
    if (!req.user?.organizationId) {
      return res.status(403).json({
        success: false,
        message: "You must belong to a workspace."
      });
    }

    const id = req.params.id;

    if (typeof id !== "string" || !mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid warehouse ID"
      });
    }

    const warehouse = await Warehouse.findOne({
      _id: id,
      organization: req.user.organizationId
    });

    if (!warehouse) {
      return res.status(404).json({
        success: false,
        message: "Warehouse not found"
      });
    }

    return res.status(200).json({
      success: true,
      data: warehouse
    });
  } catch (error) {
    console.error("Get warehouse error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch warehouse"
    });
  }
};

// UPDATE warehouse
export const updateWarehouse = async (req: Request, res: Response) => {
  try {
    if (!req.user?.organizationId) {
      return res.status(403).json({
        success: false,
        message: "You must belong to a workspace."
      });
    }

    const id = req.params.id;

    if (typeof id !== "string" || !mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid warehouse ID"
      });
    }

    const { name, location, capacity } = req.body;

    const updates: {
      name?: string;
      location?: string;
      capacity?: number;
    } = {};

    if (name !== undefined) {
      if (typeof name !== "string" || !name.trim()) {
        return res.status(400).json({
          success: false,
          message: "Name must be a non-empty string"
        });
      }

      updates.name = name.trim();
    }

    if (location !== undefined) {
      if (typeof location !== "string" || !location.trim()) {
        return res.status(400).json({
          success: false,
          message: "Location must be a non-empty string"
        });
      }

      updates.location = location.trim();
    }

    if (capacity !== undefined) {
      if (
        typeof capacity !== "number" ||
        !Number.isFinite(capacity) ||
        capacity < 0
      ) {
        return res.status(400).json({
          success: false,
          message: "Capacity must be a valid number greater than or equal to 0"
        });
      }

      updates.capacity = capacity;
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "Provide at least one field to update"
      });
    }

    // Find warehouse only inside the current workspace
    const existingWarehouse = await Warehouse.findOne({
      _id: id,
      organization: req.user.organizationId
    });

    if (!existingWarehouse) {
      return res.status(404).json({
        success: false,
        message: "Warehouse not found"
      });
    }

    // Only Admin or the warehouse creator can update it
    if (
      req.user.role !== "admin" &&
      existingWarehouse.createdBy?.toString() !== req.user.userId
    ) {
      return res.status(403).json({
        success: false,
        message: "You can only edit warehouses created by you"
      });
    }

    existingWarehouse.set(updates);

    const warehouse = await existingWarehouse.save();
    await createAuditLog({
  organizationId: req.user.organizationId!,
  userId: req.user.userId,
  userRole: req.user.role,
  action: "warehouse_updated",
  entityType: "warehouse",
  entityId: warehouse._id.toString(),
  entityName: warehouse.name,
  details: {
    updatedFields: Object.keys(updates)
  }
});
    // Notify other company members after a successful Admin update.
if (req.user.role === "admin") {
  try {
    await createOrganizationNotification({
      organizationId: req.user.organizationId,
      actorId: req.user.userId,
      actorRole: req.user.role,
      type: "warehouse_updated",
      resourceId: warehouse._id.toString(),
      resourceName: warehouse.name
    });
  } catch (notificationError) {
    console.error(
      "Failed to create warehouse update notifications:",
      notificationError
    );
  }
}

    return res.status(200).json({
      success: true,
      message: "Warehouse updated successfully",
      data: warehouse
    });
  } catch (error) {
    console.error("Update warehouse error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update warehouse"
    });
  }
};

// DELETE warehouse
export const deleteWarehouse = async (req: Request, res: Response) => {
  try {
    if (!req.user?.organizationId) {
      return res.status(403).json({
        success: false,
        message: "You must belong to a workspace."
      });
    }

    const id = req.params.id;

    if (typeof id !== "string" || !mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid warehouse ID"
      });
    }

    // Find warehouse only inside the current workspace
    const warehouse = await Warehouse.findOne({
      _id: id,
      organization: req.user.organizationId
    });

    if (!warehouse) {
      return res.status(404).json({
        success: false,
        message: "Warehouse not found"
      });
    }

    // Only Admin or the warehouse creator can delete it
    if (
      req.user.role !== "admin" &&
      warehouse.createdBy?.toString() !== req.user.userId
    ) {
      return res.status(403).json({
        success: false,
        message: "You can only delete warehouses created by you"
      });
    }

    await warehouse.deleteOne();
    await createAuditLog({
  organizationId: req.user.organizationId!,
  userId: req.user.userId,
  userRole: req.user.role,
  action: "warehouse_deleted",
  entityType: "warehouse",
  entityId: warehouse._id.toString(),
  entityName: warehouse.name,
  details: {
    location: warehouse.location
  }
});

    return res.status(200).json({
      success: true,
      message: "Warehouse deleted successfully"
    });
  } catch (error) {
    console.error("Delete warehouse error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete warehouse"
    });
  }
};
