import "dotenv/config";
import mongoose from "mongoose";

const APPLY = process.argv.includes("--apply");

const EXPECTED = {
  users: 7,
  staff: 6,
  products: 2,
  warehouses: 4,
  movements: 15,
};

const COMPANY_NAME = "StockWise Company";
const ADMIN_EMAIL = "admin@stockwise.com";

function stop(message: string): never {
  throw new Error(message);
}

function hasOrganization(value: any): boolean {
  return value !== undefined && value !== null;
}

async function inspectDatabase(db: any, session?: any) {
  const options = session ? { session } : {};

  const users = await db.collection("users").find({}, options).toArray();
  const products = await db.collection("products").find({}, options).toArray();
  const warehouses = await db.collection("warehouses").find({}, options).toArray();
  const movements = await db.collection("stockmovements").find({}, options).toArray();
  const organizations = await db.collection("organizations").find({}, options).toArray();

  const admins = users.filter(
    (user: any) => user.email?.toLowerCase() === ADMIN_EMAIL && user.role === "admin"
  );

  if (users.length !== EXPECTED.users) {
    stop(`Expected ${EXPECTED.users} users, found ${users.length}.`);
  }

  if (products.length !== EXPECTED.products) {
    stop(`Expected ${EXPECTED.products} products, found ${products.length}.`);
  }

  if (warehouses.length !== EXPECTED.warehouses) {
    stop(`Expected ${EXPECTED.warehouses} warehouses, found ${warehouses.length}.`);
  }

  if (movements.length !== EXPECTED.movements) {
    stop(`Expected ${EXPECTED.movements} stock movements, found ${movements.length}.`);
  }

  if (admins.length !== 1) {
    stop(`Expected exactly one ${ADMIN_EMAIL} Admin account, found ${admins.length}.`);
  }

  const admin = admins[0];
  const staff = users.filter((user: any) => user.role === "staff");

  if (staff.length !== EXPECTED.staff) {
    stop(`Expected ${EXPECTED.staff} Staff accounts, found ${staff.length}.`);
  }

  const userIds = new Set(users.map((user: any) => user._id.toString()));
  const productIds = new Set(products.map((product: any) => product._id.toString()));
  const warehouseIds = new Set(warehouses.map((warehouse: any) => warehouse._id.toString()));

  for (const product of products) {
    if (!product.sku) {
      stop(`Product ${product.name} has no SKU.`);
    }

    if (product.warehouse && !warehouseIds.has(product.warehouse.toString())) {
      stop(`Product ${product.name} references a warehouse that does not exist.`);
    }
  }

  const skus = products.map((product: any) => product.sku);
  if (new Set(skus).size !== skus.length) {
    stop("Duplicate product SKUs were found. Migration stopped.");
  }

  for (const warehouse of warehouses) {
    if (warehouse.createdBy && !userIds.has(warehouse.createdBy.toString())) {
      stop(`Warehouse ${warehouse.name} references a creator that does not exist.`);
    }
  }

  for (const movement of movements) {
    if (!movement.product || !productIds.has(movement.product.toString())) {
      stop(`Stock movement ${movement._id} references a missing product.`);
    }
  }

  const existingOrganization = organizations.length === 1
    ? organizations[0]
    : null;

  if (organizations.length > 1) {
    stop(`Found ${organizations.length} organizations. Expected zero or one.`);
  }

  if (existingOrganization) {
    const isExpectedOrganization =
      existingOrganization.name === COMPANY_NAME &&
      existingOrganization.type === "company" &&
      existingOrganization.owner?.toString() === admin._id.toString();

    const fullyMigrated =
      isExpectedOrganization &&
      admin.organization?.toString() === existingOrganization._id.toString() &&
      products.every((item: any) =>
        item.organization?.toString() === existingOrganization._id.toString()
      ) &&
      warehouses.every((item: any) =>
        item.organization?.toString() === existingOrganization._id.toString()
      ) &&
      movements.every((item: any) =>
        item.organization?.toString() === existingOrganization._id.toString()
      ) &&
      staff.every((item: any) => !hasOrganization(item.organization));

    if (fullyMigrated) {
      return {
        status: "complete",
        admin,
        staff,
        products,
        warehouses,
        movements,
        organization: existingOrganization,
      };
    }

    stop("An organization already exists, but the migration is incomplete or does not match the expected workspace. No changes made.");
  }

  if (hasOrganization(admin.organization)) {
    stop("The Admin already has an organization assignment. No changes made.");
  }

  if (staff.some((user: any) => hasOrganization(user.organization))) {
    stop("At least one Staff account is already assigned to an organization. No changes made.");
  }

  for (const collection of [products, warehouses, movements]) {
    if (collection.some((item: any) => hasOrganization(item.organization))) {
      stop("Some inventory records already have organization assignments. No changes made.");
    }
  }

  return {
    status: "ready",
    admin,
    staff,
    products,
    warehouses,
    movements,
    organization: null,
  };
}

async function main() {
  if (!process.env.MONGODB_URI) {
    stop("MONGODB_URI is missing. Check your local environment configuration.");
  }

  await mongoose.connect(process.env.MONGODB_URI);
  const db = mongoose.connection.db!;

  try {
    console.log("\n--- STOCKWISE WORKSPACE MIGRATION ---");
    console.log("Mode:", APPLY ? "APPLY" : "DRY RUN");

    if (!APPLY) {
      const result = await inspectDatabase(db);

      if (result.status === "complete") {
        console.log("\nMigration has already been completed successfully.");
        return;
      }

      console.log("\nPre-migration checks passed:");
      console.log("Admin:", result.admin.name);
      console.log("Staff accounts to leave unassigned:", result.staff.length);
      console.log("Products to assign:", result.products.length);
      console.log("Warehouses to assign:", result.warehouses.length);
      console.log("Stock movements to assign:", result.movements.length);
      console.log("Existing warehouse creator references: preserved");
      console.log("Existing product-to-warehouse references: preserved");
      console.log("\nNo database changes were made.");
      console.log('When ready, run: npx tsx .\\migrate-workspace.ts --apply');
      return;
    }

    const session = await mongoose.startSession();

    try {
      await session.withTransaction(async () => {
        const result = await inspectDatabase(db, session);

        if (result.status === "complete") {
          console.log("Migration was already completed. Nothing to change.");
          return;
        }

        const now = new Date();

        const organizationResult = await db.collection("organizations").insertOne(
          {
            name: COMPANY_NAME,
            type: "company",
            owner: result.admin._id,
            createdAt: now,
            updatedAt: now,
          },
          { session }
        );

        const organizationId = organizationResult.insertedId;
        const unassigned = {
          $or: [
            { organization: { $exists: false } },
            { organization: null },
          ],
        };

        const adminUpdate = await db.collection("users").updateOne(
          {
            _id: result.admin._id,
            role: "admin",
            ...unassigned,
          },
          { $set: { organization: organizationId } },
          { session }
        );

        if (adminUpdate.modifiedCount !== 1) {
          stop("Could not assign the Admin to the new organization.");
        }

        const productUpdate = await db.collection("products").updateMany(
          unassigned,
          { $set: { organization: organizationId } },
          { session }
        );

        const warehouseUpdate = await db.collection("warehouses").updateMany(
          unassigned,
          { $set: { organization: organizationId } },
          { session }
        );

        const movementUpdate = await db.collection("stockmovements").updateMany(
          unassigned,
          { $set: { organization: organizationId } },
          { session }
        );

        if (productUpdate.modifiedCount !== EXPECTED.products) {
          stop("Product assignment count did not match the expected count.");
        }

        if (warehouseUpdate.modifiedCount !== EXPECTED.warehouses) {
          stop("Warehouse assignment count did not match the expected count.");
        }

        if (movementUpdate.modifiedCount !== EXPECTED.movements) {
          stop("Stock movement assignment count did not match the expected count.");
        }

        console.log("Workspace and inventory assignments prepared inside transaction.");
      });
    } finally {
      await session.endSession();
    }

    const verification = await inspectDatabase(db);

    if (verification.status !== "complete") {
      stop("Post-migration verification did not confirm completion.");
    }

    console.log("\n--- MIGRATION VERIFIED ---");
    console.log("Organization:", verification.organization.name);
    console.log("Admin:", verification.admin.name);
    console.log("Products assigned:", verification.products.length);
    console.log("Warehouses assigned:", verification.warehouses.length);
    console.log("Stock movements assigned:", verification.movements.length);
    console.log("Staff left unassigned:", verification.staff.length);
    console.log("\nMigration completed and verified successfully.");
    console.log("The existing product-to-warehouse and warehouse creator references were preserved.");
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((error) => {
  console.error("\nMIGRATION STOPPED:", error.message || error);
  process.exitCode = 1;
});
