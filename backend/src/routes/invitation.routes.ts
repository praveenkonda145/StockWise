
import { Router } from "express";

import authMiddleware from "../middleware/auth.middleware";
import companyAdminOnly from "../middleware/companyAdminOnly";

import {
  createInvitation,
  getInvitations,
  revokeInvitation,
  deleteInvitation
} from "../controllers/invitation.controller";

const router = Router();

// All invitation routes require authentication
// and company Admin permission
router.use(authMiddleware);
router.use(companyAdminOnly);

// Create invitation
router.post("/", createInvitation);

// List invitations
router.get("/", getInvitations);

// Revoke invitation
router.patch("/:id/revoke", revokeInvitation);

// Permanently delete invitation
router.delete("/:id", deleteInvitation);

export default router;
