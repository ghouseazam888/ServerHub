
import express from "express";

import { protect } from "../middleware/authMiddleware.js";

import {
    createInviteController,
    joinServerWithInviteController,
    getServerInvitesController,
    revokeInviteController,
    validateInviteController
} from "../controllers/inviteController.js";

const router = express.Router();

// Validate invitation (public route)
router.get(
    "/invites/:token",
    validateInviteController
);

router.use(protect);

// Generate invitation
router.post(
    "/servers/:serverId/invites",
    createInviteController
);

// Join server using invitation code
router.post(
    "/invites/:code/join",
    joinServerWithInviteController
);

// Get server invitations
router.get(
    "/servers/:serverId/invites",
    getServerInvitesController
);

// Revoke invitation
router.delete(
    "/invites/:id",
    revokeInviteController
);

export default router;
