import express from "express";

import {
    getSystemOverview,
    getSystemSettings,
    listSystemReports,
    listSystemUsers,
    setSystemUserStatus,
    updateSystemReport,
    updateSystemSettings
} from "../controllers/systemAdminController.js";
import { protect } from "../middleware/authMiddleware.js";
import { requireSystemAdmin } from "../middleware/systemAdminMiddleware.js";

const router = express.Router();

router.use(protect, requireSystemAdmin);

router.get("/overview", getSystemOverview);
router.get("/users", listSystemUsers);
router.patch("/users/:userId/status", setSystemUserStatus);
router.get("/reports", listSystemReports);
router.patch("/reports/:reportId", updateSystemReport);
router.get("/settings", getSystemSettings);
router.put("/settings", updateSystemSettings);

export default router;
