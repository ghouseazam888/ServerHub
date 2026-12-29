
import express from "express";

import { protect } from "../middleware/authMiddleware.js";

import {
    createRoleController,
    getServerRolesController,
    updateRolePermissionsController,
    deleteRoleController,
    assignRoleController,
    removeRoleController
} from "../controllers/roleController.js";

const router = express.Router();

// All role routes require login
router.use(protect);

// Create a role
router.post(
    "/servers/:serverId/roles",
    createRoleController
);

// Get server roles
router.get(
    "/servers/:serverId/roles",
    getServerRolesController
);

// Update role permissions
router.put(
    "/roles/:id",
    updateRolePermissionsController
);

// Delete a role
router.delete(
    "/roles/:id",
    deleteRoleController
);

// Assign a role to a member
router.post(
    "/servers/:serverId/members/:userId/roles",
    assignRoleController
);

// Remove a role from a member
router.delete(
    "/servers/:serverId/members/:userId/roles/:roleId",
    removeRoleController
);

export default router;
