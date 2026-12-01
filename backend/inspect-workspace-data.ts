import "dotenv/config";
import mongoose from "mongoose";
import User from "./src/models/User";
import Product from "./src/models/Product";
import Warehouse from "./src/models/Warehouse";
import StockMovement from "./src/models/StockMovement";

async function inspect() {
  try {
    await mongoose.connect(process.env.MONGODB_URI!);

    const users = await User.find().select("name role").lean();

    console.log("\n--- EXISTING USERS ---");
    users.forEach((user, index) => {
      console.log(`${index + 1}. ${user.name} | Role: ${user.role}`);
    });

    console.log("\n--- EXISTING DATA COUNTS ---");
    console.log("Users:", await User.countDocuments());
    console.log("Products:", await Product.countDocuments());
    console.log("Warehouses:", await Warehouse.countDocuments());
    console.log("Stock movements:", await StockMovement.countDocuments());

  } catch (error) {
    console.error("Database inspection failed:", error);
  } finally {
    await mongoose.disconnect();
  }
}

inspect();
