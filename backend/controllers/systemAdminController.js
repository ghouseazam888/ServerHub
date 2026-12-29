import mongoose from "mongoose";

import Channel from "../models/Channel.js";
import Message from "../models/Message.js";
import PlatformSettings from "../models/PlatformSettings.js";
import Report from "../models/Report.js";
import Server from "../models/serverModel.js";
import ServerMember from "../models/serverMemberModel.js";
import User from "../models/userModel.js";
import { getPlatformSettings } from "../services/platformSettingsService.js";
import { isSystemAdminEmail } from "../utils/systemAdmin.js";

export const getSystemOverview = async (req, res) => {
    const [
        totalUsers,
        activeUsers,
        inactiveUsers,
        totalServers,
        totalMembers,
        totalChannels,
        totalMessages,
        openReports,
        recentServers,
        recentChannels,
        recentMessages
    ] = await Promise.all([
        User.countDocuments(),
        User.countDocuments({ isActive: true }),
        User.countDocuments({ isActive: false }),
        Server.countDocuments(),
        ServerMember.countDocuments(),
        Channel.countDocuments(),
        Message.countDocuments(),
        Report.countDocuments({ status: "open" }),
        Server.find()
            .sort({ createdAt: -1 })
            .limit(8)
            .populate("owner", "name username")
            .lean(),
        Channel.find()
            .sort({ createdAt: -1 })
            .limit(8)
            .populate("server", "name")
            .lean(),
        Message.find({ channel: { $ne: null } })
            .sort({ createdAt: -1 })
            .limit(8)
            .populate("sender", "name username")
            .populate("channel", "name")
            .lean()
    ]);

    res.status(200).json({
        success: true,
        overview: {
            totalUsers,
            activeUsers,
            inactiveUsers,
            totalServers,
            totalMembers,
            totalChannels,
            totalMessages,
            openReports,
            recentServers,
            recentChannels,
            recentMessages
        }
    });
};

export const listSystemUsers = async (req, res) => {
    const search = String(req.query.search || "").trim();
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = 50;
    const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const query = search
        ? {
            $or: [
                { name: { $regex: escapedSearch, $options: "i" } },
                { username: { $regex: escapedSearch, $options: "i" } },
                { email: { $regex: escapedSearch, $options: "i" } }
            ]
        }
        : {};

    const [users, total] = await Promise.all([
        User.find(query)
            .select("name username email isActive status createdAt lastSeen profileImage")
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .lean(),
        User.countDocuments(query)
    ]);

    res.status(200).json({
        success: true,
        users: users.map((user) => ({
            ...user,
            isSystemAdmin: isSystemAdminEmail(user.email)
        })),
        total,
        page,
        pages: Math.ceil(total / limit)
    });
};

export const setSystemUserStatus = async (req, res) => {
    const { userId } = req.params;
    const { isActive } = req.body;

    if (!mongoose.Types.ObjectId.isValid(userId)) {
        return res.status(400).json({
            success: false,
            message: "Invalid user ID."
        });
    }

    if (typeof isActive !== "boolean") {
        return res.status(400).json({
            success: false,
            message: "isActive must be true or false."
        });
    }

    if (String(req.user.userId) === String(userId) && !isActive) {
        return res.status(400).json({
            success: false,
            message: "You cannot deactivate your own account."
        });
    }

    const targetUser = await User.findById(userId);

    if (!targetUser) {
        return res.status(404).json({
            success: false,
            message: "User not found."
        });
    }

    if (!isActive && isSystemAdminEmail(targetUser.email)) {
        return res.status(400).json({
            success: false,
            message: "System administrator accounts cannot be deactivated here."
        });
    }

    targetUser.isActive = isActive;
    await targetUser.save();

    if (!isActive) {
        const io = req.app.get("io");
        io?.in(`user:${userId}`).disconnectSockets(true);
    }

    res.status(200).json({
        success: true,
        message: isActive
            ? "User account reactivated."
            : "User account deactivated.",
        user: {
            _id: targetUser._id,
            name: targetUser.name,
            username: targetUser.username,
            email: targetUser.email,
            isActive: targetUser.isActive,
            status: targetUser.status,
            createdAt: targetUser.createdAt,
            lastSeen: targetUser.lastSeen
        }
    });
};

export const listSystemReports = async (req, res) => {
    const status = ["open", "reviewed", "dismissed"].includes(req.query.status)
        ? req.query.status
        : undefined;
    const query = status ? { status } : {};
    const reports = await Report.find(query)
        .sort({ createdAt: -1 })
        .limit(200)
        .populate("reporter", "name username email")
        .populate("reviewedBy", "name username")
        .populate("targetId")
        .lean();

    await Promise.all(
        reports
            .filter(
                (report) =>
                    report.targetType === "message" &&
                    report.targetId?.sender
            )
            .map(async (report) => {
                report.targetId.sender = await User.findById(
                    report.targetId.sender
                )
                    .select("name username")
                    .lean();
            })
    );

    res.status(200).json({
        success: true,
        reports
    });
};

export const updateSystemReport = async (req, res) => {
    const { reportId } = req.params;
    const { status, reviewNote = "" } = req.body;

    if (!mongoose.Types.ObjectId.isValid(reportId)) {
        return res.status(400).json({
            success: false,
            message: "Invalid report ID."
        });
    }

    if (!["reviewed", "dismissed", "open"].includes(status)) {
        return res.status(400).json({
            success: false,
            message: "Choose a valid report status."
        });
    }

    if (typeof reviewNote !== "string" || reviewNote.length > 1000) {
        return res.status(400).json({
            success: false,
            message: "Review notes must be 1000 characters or fewer."
        });
    }

    const report = await Report.findById(reportId);

    if (!report) {
        return res.status(404).json({
            success: false,
            message: "Report not found."
        });
    }

    report.status = status;
    report.reviewNote = reviewNote.trim();
    report.reviewedBy = status === "open" ? null : req.user.userId;
    report.reviewedAt = status === "open" ? null : new Date();
    await report.save();

    res.status(200).json({
        success: true,
        report
    });
};

export const getSystemSettings = async (req, res) => {
    const settings = await getPlatformSettings();

    res.status(200).json({
        success: true,
        settings
    });
};

export const updateSystemSettings = async (req, res) => {
    const { registrationEnabled, maintenanceMode } = req.body;

    if (
        typeof registrationEnabled !== "boolean" ||
        typeof maintenanceMode !== "boolean"
    ) {
        return res.status(400).json({
            success: false,
            message: "Registration and maintenance settings must be true or false."
        });
    }

    const settings = await PlatformSettings.findOneAndUpdate(
        { key: "global" },
        {
            $set: {
                registrationEnabled,
                maintenanceMode,
                updatedBy: req.user.userId
            }
        },
        {
            new: true,
            upsert: true,
            setDefaultsOnInsert: true
        }
    );

    if (maintenanceMode) {
        const io = req.app.get("io");
        const sockets = await io?.fetchSockets();
        sockets?.forEach((connectedSocket) => {
            if (!connectedSocket.data.isSystemAdmin) {
                connectedSocket.disconnect(true);
            }
        });
    }

    res.status(200).json({
        success: true,
        settings
    });
};
