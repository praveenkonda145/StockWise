import "dotenv/config";
import mongoose from "mongoose";
import { EJSON } from "bson";
import fs from "fs";
import path from "path";

async function createBackup() {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error("MONGODB_URI is missing");
    }

    await mongoose.connect(process.env.MONGODB_URI);

    const db = mongoose.connection.db;

    if (!db) {
      throw new Error("Database connection is unavailable");
    }

    const backupFolder = path.join(
      process.cwd(),
      "backups",
      `workspace-migration-${new Date().toISOString().replace(/[:.]/g, "-")}`
    );

    fs.mkdirSync(backupFolder, { recursive: true });

    const collections = [
      "users",
      "products",
      "warehouses",
      "stockmovements"
    ];

    const summary: Record<string, number> = {};

    for (const collectionName of collections) {
      const records = await db
        .collection(collectionName)
        .find({})
        .toArray();

      const filePath = path.join(
        backupFolder,
        `${collectionName}.json`
      );

      fs.writeFileSync(
        filePath,
        EJSON.stringify(records, null, 2),
        "utf8"
      );

      summary[collectionName] = records.length;
    }

    fs.writeFileSync(
      path.join(backupFolder, "backup-summary.json"),
      JSON.stringify(
        {
          createdAt: new Date().toISOString(),
          collections: summary
        },
        null,
        2
      )
    );

    console.log("\nBACKUP CREATED SUCCESSFULLY");
    console.log("Folder:", backupFolder);
    console.log("\nRecord counts:");

    for (const [collection, count] of Object.entries(summary)) {
      console.log(`${collection}: ${count}`);
    }

  } catch (error) {
    console.error("Backup failed:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

createBackup();
