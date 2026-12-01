
import mongoose, { Schema, Types } from "mongoose";

interface IProduct {
  name: string;
  sku: string;
  description?: string;
  category: string;
  price: number;
  quantity: number;
  minimumStockLevel: number;
  warehouse?: Types.ObjectId;
  organization?: Types.ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
}

const productSchema = new Schema<IProduct>(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },

    sku: {
      type: String,
      required: true,
      trim: true
    },

    description: {
      type: String,
      trim: true
    },

    category: {
      type: String,
      required: true,
      trim: true
    },

    price: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isFinite,
        message: "Price must be a valid number."
      }
    },

    quantity: {
      type: Number,
      default: 0,
      min: 0,
      validate: [
        {
          validator: Number.isInteger,
          message: "Quantity must be a whole number."
        },
        {
          validator: Number.isFinite,
          message: "Quantity must be a valid number."
        }
      ]
    },

    minimumStockLevel: {
      type: Number,
      default: 5,
      min: 0,
      validate: [
        {
          validator: Number.isInteger,
          message: "Minimum stock level must be a whole number."
        },
        {
          validator: Number.isFinite,
          message: "Minimum stock level must be a valid number."
        }
      ]
    },

    warehouse: {
      type: Schema.Types.ObjectId,
      ref: "Warehouse"
    },

    organization: {
      type: Schema.Types.ObjectId,
      ref: "Organization"
    }
  },
  {
    timestamps: true
  }
);

// SKU must be unique within each workspace.
productSchema.index(
  { organization: 1, sku: 1 },
  { unique: true }
);

const Product =
  mongoose.models.Product ||
  mongoose.model<IProduct>("Product", productSchema);

export default Product;
