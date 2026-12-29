
import express from "express";

import {
    createChannelController,
    getAllChannelsController,
    getChannelByIdController,
    updateChannelController,
    deleteChannelController
} from "../controllers/channelController.js";

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// Create channel
router.post(
    "/servers/:serverId/channels",
    protect,
    createChannelController
);

// Get all channels
router.get(
    "/servers/:serverId/channels",
    protect,
    getAllChannelsController
);

// Get channel by ID
router.get(
    "/channels/:id",
    protect,
    getChannelByIdController
);

// Update channel
router.put(
    "/channels/:id",
    protect,
    updateChannelController
);

// Delete channel
router.delete(
    "/channels/:id",
    protect,
    deleteChannelController
);

export default router;
