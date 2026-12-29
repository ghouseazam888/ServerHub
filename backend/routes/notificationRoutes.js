
import express from "express";
import { protect } from "../middleware/authMiddleware.js";

import {
    getNotificationsController,
    markNotificationAsReadController,
    markAllNotificationsAsReadController
} from "../controllers/notificationController.js";

const router = express.Router();

router.use(protect);

// GET all notifications
router.get("/", getNotificationsController);

// PUT mark all notifications as read
router.put("/read-all", markAllNotificationsAsReadController);

// PUT mark one notification as read
router.put("/:id/read", markNotificationAsReadController);

export default router;
