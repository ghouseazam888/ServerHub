import Channel from "../models/Channel.js";
import Role from "../models/Role.js";
import {
    canAccessPrivateChannel,
    getServerPermissionContext,
    requireChannelPermission,
    requireServerPermission
} from "./serverPermissionService.js";

const validateAllowedRoles = async (allowedRoles, serverId) => {
    if (!Array.isArray(allowedRoles) ||
        allowedRoles.some((role) => typeof role !== "string")) {
        throw new Error("Invalid allowed channel roles");
    }

    const customRoleIds = allowedRoles.filter(
        (role) => !["owner", "admin", "member"].includes(role)
    );

    if (customRoleIds.some((roleId) => !/^[0-9a-fA-F]{24}$/.test(roleId))) {
        throw new Error("Invalid allowed channel roles");
    }

    if (customRoleIds.length > 0) {
        const matchingRoles = await Role.countDocuments({
            server: serverId,
            _id: { $in: customRoleIds }
        });

        if (matchingRoles !== new Set(customRoleIds).size) {
            throw new Error("One or more channel roles do not belong to this server");
        }
    }
};

// CREATE CHANNEL
export const createChannel = async (serverId, userId, data) => {
    await requireServerPermission(serverId, userId, "createChannels");

    if (!data.name || !data.name.trim()) {
        throw new Error("Channel name is required");
    }

    const type = data.type === "voice" ? "voice" : "text";
    const allowedRoles = data.allowedRoles || [];
    await validateAllowedRoles(allowedRoles, serverId);

    return Channel.create({
        server: serverId,
        name: data.name,
        description: data.description || "",
        category: data.category || "General",
        type,
        isPrivate: data.isPrivate || false,
        allowedRoles,
        createdBy: userId
    });
};

// GET ALL CHANNELS
export const getAllChannels = async (serverId, userId) => {
    const context = await getServerPermissionContext(serverId, userId);

    if (!context.permissions.viewServer || !context.permissions.viewChannels) {
        throw new Error("MISSING_PERMISSION:viewChannels");
    }

    const channels = await Channel.find({ server: serverId })
        .sort({ createdAt: 1 });

    return channels.filter(
        (channel) =>
            !channel.isPrivate ||
            canAccessPrivateChannel(channel, context, userId)
    );
};

// GET CHANNEL BY ID
export const getChannelById = async (channelId, userId) => {
    const { channel } = await requireChannelPermission(
        channelId,
        userId,
        "viewChannels"
    );

    return channel;
};

// UPDATE CHANNEL
export const updateChannel = async (channelId, userId, data) => {
    const channel = await Channel.findById(channelId);

    if (!channel) {
        throw new Error("Channel not found");
    }

    await requireServerPermission(
        channel.server,
        userId,
        "manageChannels"
    );

    if (data.name !== undefined) {
        if (typeof data.name !== "string" || !data.name.trim()) {
            throw new Error("Channel name cannot be empty");
        }

        channel.name = data.name.trim();
    }

    if (data.description !== undefined) {
        channel.description = data.description;
    }

    if (data.category !== undefined) {
        channel.category = data.category;
    }

    if (data.isPrivate !== undefined) {
        channel.isPrivate = data.isPrivate;
    }

    if (data.allowedRoles !== undefined) {
        await validateAllowedRoles(data.allowedRoles, channel.server);
        channel.allowedRoles = data.allowedRoles;
    }

    await channel.save();

    return channel;
};

// DELETE CHANNEL
export const deleteChannel = async (channelId, userId) => {
    const channel = await Channel.findById(channelId);

    if (!channel) {
        throw new Error("Channel not found");
    }

    await requireServerPermission(
        channel.server,
        userId,
        "deleteChannels"
    );

    await Channel.findByIdAndDelete(channelId);

    return true;
};
