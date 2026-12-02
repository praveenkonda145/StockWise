
import "dotenv/config";
import mongoose from "mongoose";

import connectDB from "../config/db";
import User from "../models/User";
import Organization from "../models/Organization";
import OrganizationMembership from "../models/OrganizationMembership";

const applyChanges = process.argv.includes("--apply");

const migrateMemberships = async () => {
  try {
    await connectDB();

    const companies = await Organization.find({
      type: "company"
    }).select("_id name");

    let eligibleCount = 0;
    let skippedCount = 0;
    let createdCount = 0;

    console.log("\nMembership migration");
    console.log("Mode:", applyChanges ? "APPLY" : "DRY RUN");
    console.log("Company organizations found:", companies.length);

    const migrationDate = new Date();

    for (const company of companies) {
      const staffMembers = await User.find({
        organization: company._id,
        role: "staff"
      }).select("_id");

      let companyEligible = 0;

      for (const member of staffMembers) {
        const existingMembership =
          await OrganizationMembership.findOne({
            user: member._id,
            organization: company._id,
            status: "active"
          });

        if (existingMembership) {
          skippedCount++;
          continue;
        }

        eligibleCount++;
        companyEligible++;

        if (applyChanges) {
          await OrganizationMembership.create({
            user: member._id,
            organization: company._id,
            joinedAt: migrationDate,
            leftAt: null,
            status: "active"
          });

          createdCount++;
        }
      }

      console.log(
        `Company "${company.name}": ${companyEligible} eligible Staff member(s)`
      );
    }

    console.log("\nMigration summary");
    console.log("Eligible Staff:", eligibleCount);
    console.log("Already having active membership:", skippedCount);

    if (applyChanges) {
      console.log("Membership records created:", createdCount);
    } else {
      console.log("DRY RUN ONLY: No database records were changed.");
      console.log("Run with --apply only after reviewing these results.");
    }
  } catch (error) {
    console.error("Membership migration failed:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

migrateMemberships();
