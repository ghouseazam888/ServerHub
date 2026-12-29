
import express from "express";

import {
    register,
    login,
    getMe,
    logout,
    refresh
} from "../controllers/authController.js";

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/register", register);

router.post("/login", login);

router.post("/refresh", refresh);

router.get("/me", protect, getMe);

router.post("/logout", protect, logout);

export default router;
