import mongoose from "mongoose";

import Channel from "../models/Channel.js";
import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";
import Report from "../models/Report.js";
import Server from "../models/serverModel.js";
import ServerMember from "../models/serverMemberModel.js";
import User from "../models/userModel.js";

const reportTargets = {
    user: User,
    message: Message,
    channel: Channel,
    server: Server
};

export const createReport = async (req, res) => {
    const { targetType, targetId, reason } = req.body;
    const targetModel = Object.hasOwn(reportTargets, targetType)
        ? reportTargets[targetType]
        : null;

    if (
        !targetModel ||
        !mongoose.Types.ObjectId.isValid(targetId) ||
        typeof reason !== "string" ||
        reason.trim().length < 5 ||
        reason.trim().length > 1000
    ) {
        return res.status(400).json({
            success: false,
            message: "Choose a valid item and provide a reason between 5 and 1000 characters."
        });
    }

    const target = await targetModel.findById(targetId);

    if (!target) {
        return res.status(404).json({
            success: false,
            message: "The item being reported could not be found."
        });
    }

    const reporterId = String(req.user.userId);

    if (
        (targetType === "user" && String(target._id) === reporterId) ||
        (targetType === "message" && String(target.sender) === reporterId)
    ) {
        return res.status(400).json({
            success: false,
            message: "You cannot report your own account or message."
        });
    }

    if (targetType === "server") {
        const membership = await ServerMember.findOne({
            server: target._id,
            user: reporterId
        });

        if (!membership) {
            return res.status(403).json({
                success: false,
                message: "You must be a member of the server to report it."
            });
        }
    }

    let channel = null;
    if (targetType === "channel") {
        channel = target;
    } else if (targetType === "message" && target.channel) {
        channel = await Channel.findById(target.channel);
    }

    if (channel) {
        const membership = await ServerMember.findOne({
            server: channel.server,
            user: reporterId
        });

        if (!membership) {
            return res.status(403).json({
                success: false,
                message: "You must be a server member to report this content."
            });
        }

        const canViewPrivateChannel =
            ["owner", "admin"].includes(membership.role) ||
            channel.createdBy?.toString() === reporterId ||
            (channel.allowedRoles || []).includes(membership.role);

        if (channel.isPrivate && !canViewPrivateChannel) {
            return res.status(403).json({
                success: false,
                message: "You cannot report content from a private channel you cannot access."
            });
        }
    }

    if (targetType === "message" && target.conversation) {
        const conversation = await Conversation.findById(target.conversation);
        const isParticipant = conversation?.participants.some(
            (participant) => String(participant) === reporterId
        );

        if (!isParticipant) {
            return res.status(403).json({
                success: false,
                message: "You must be part of the conversation to report this message."
            });
        }
    }

    const existingReport = await Report.findOne({
        reporter: reporterId,
        targetType,
        targetId,
        status: "open"
    });

    if (existingReport) {
        return res.status(409).json({
            success: false,
            message: "You already have an open report for this item."
        });
    }

    const report = await Report.create({
        reporter: reporterId,
        targetType,
        targetModel: targetModel.modelName,
        targetId,
        reason: reason.trim()
    });

    res.status(201).json({
        success: true,
        message: "Report submitted for review.",
        reportId: report._id
    });
};
