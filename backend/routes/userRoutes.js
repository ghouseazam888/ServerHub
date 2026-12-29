
import express from "express";

import {
    searchUsers,
    getUserById,
    updateUserProfile,
    getUserServers
} from "../controllers/userController.js";

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);

// Search registered users
router.get("/search", searchUsers);

// Update logged-in user's profile
router.put("/profile", updateUserProfile);

// Get user's joined servers
router.get("/:id/servers", getUserServers);

// Get user information
router.get("/:id", getUserById);

export default router;
