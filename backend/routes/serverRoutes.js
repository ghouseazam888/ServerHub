
import express from "express";

import {
    createServer,
    joinServer,
    getUserServers,
    getServerById,
    updateServer,
    leaveServer,
    getServerMembers,
    removeServerMember,
    setServerMemberRole,
    deleteServer
} from "../controllers/serverController.js";

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);

// Create server
router.post("/", createServer);

// Get logged-in user's servers
router.get("/", getUserServers);

// Leave server
router.post("/:serverId/leave", leaveServer);

// Get server members
router.get("/:serverId/members", getServerMembers);

// Remove server member
router.delete("/:serverId/members/:userId", removeServerMember);
router.patch("/:serverId/members/:userId/role", setServerMemberRole);

// Get server details
router.get("/:serverId", getServerById);

// Update server
router.put("/:serverId", updateServer);

router.delete("/:serverId", deleteServer);

// Join server
router.post("/:serverId/join", joinServer);

export default router;
