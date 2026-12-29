
import Server from "../models/serverModel.js";
import ServerMember from "../models/serverMemberModel.js";
import Channel from "../models/Channel.js";

// CREATE CHANNEL
export const createChannel = async (serverId, userId, data) => {

    const server = await Server.findById(serverId);

    if (!server) {
        throw new Error("Server not found");
    }

    const member = await ServerMember.findOne({
        server: serverId,
        user: userId
    });

    if (!member) {
        throw new Error("You are not a member of this server");
    }

    if (member.role !== "owner" && member.role !== "admin") {
        throw new Error("Only server owner or admin can create channels");
    }

    if (!data.name || !data.name.trim()) {
        throw new Error("Channel name is required");
    }

    const type = data.type === "voice" ? "voice" : "text";

    const channel = await Channel.create({
        server: serverId,
        name: data.name,
        description: data.description || "",
        category: data.category || "General",
        type,
        isPrivate: data.isPrivate || false,
        allowedRoles: data.allowedRoles || [],
        createdBy: userId
    });

    return channel;
};


// GET ALL CHANNELS

export const getAllChannels = async (serverId, userId) => {
    const server = await Server.findById(serverId);

    if (!server) {
        throw new Error("Server not found");
    }

    const member = await ServerMember.findOne({
        server: serverId,
        user: userId
    });

    if (!member) {
        throw new Error("You are not a member of this server");
    }

    const isOwnerOrAdmin = ["owner", "admin"].includes(member.role);

    let query = {
        server: serverId
    };

    // Owner and admin can see every channel.
    if (!isOwnerOrAdmin) {
        query.$or = [
            { isPrivate: false },
            { allowedRoles: member.role },
            { createdBy: userId }
        ];
    }

    const channels = await Channel.find(query)
        .sort({ createdAt: 1 });

    return channels;
};



// GET CHANNEL BY ID
export const getChannelById = async (channelId, userId) => {

    const channel = await Channel.findById(channelId);

    if (!channel) {
        throw new Error("Channel not found");
    }

    const member = await ServerMember.findOne({
        server: channel.server,
        user: userId
    });

    if (!member) {
        throw new Error("You are not a member of this server");
    }

    if (
        channel.isPrivate &&
        !channel.allowedRoles.includes(member.role) &&
        channel.createdBy.toString() !== userId.toString()
    ) {
        throw new Error("You do not have permission to view this channel");
    }

    return channel;
};


// UPDATE CHANNEL
export const updateChannel = async (channelId, userId, data) => {

    const channel = await Channel.findById(channelId);

    if (!channel) {
        throw new Error("Channel not found");
    }

    const member = await ServerMember.findOne({
        server: channel.server,
        user: userId
    });

    if (!member) {
        throw new Error("You are not a member of this server");
    }

    if (member.role !== "owner" && member.role !== "admin") {
        throw new Error("Only server owner or admin can update channels");
    }

    if (data.name !== undefined) {
        if (!data.name.trim()) {
            throw new Error("Channel name cannot be empty");
        }

        channel.name = data.name;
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

    const member = await ServerMember.findOne({
        server: channel.server,
        user: userId
    });

    if (!member) {
        throw new Error("You are not a member of this server");
    }

    if (member.role !== "owner" && member.role !== "admin") {
        throw new Error("Only server owner or admin can delete channels");
    }

    await Channel.findByIdAndDelete(channelId);

    return true;
};
