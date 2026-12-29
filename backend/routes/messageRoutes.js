
import express from "express";

import {
    getChannelMessagesController,
    sendChannelMessageController,
    editMessageController,
    deleteMessageController,
    getConversationsController,
    createOrGetConversationController,
    getDirectMessagesController,
    sendDirectMessageController
} from "../controllers/messageController.js";

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// Channel Message APIs
router.get(
    "/channels/:id/messages",
    protect,
    getChannelMessagesController
);

router.post(
    "/channels/:id/messages",
    protect,
    sendChannelMessageController
);

// Edit and Delete Message APIs
router.put(
    "/messages/:id",
    protect,
    editMessageController
);

router.delete(
    "/messages/:id",
    protect,
    deleteMessageController
);

// Conversation APIs
router.get(
    "/conversations",
    protect,
    getConversationsController
);

router.post(
    "/conversations",
    protect,
    createOrGetConversationController
);

// Direct Message APIs
router.get(
    "/conversations/:id/messages",
    protect,
    getDirectMessagesController
);

router.post(
    "/conversations/:id/messages",
    protect,
    sendDirectMessageController
);

export default router;
