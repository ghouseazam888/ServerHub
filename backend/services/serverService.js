
import Server from "../models/serverModel.js";
import ServerMember from "../models/serverMemberModel.js";
import { isSystemAdminEmail } from "../utils/systemAdmin.js";
import {
    getEffectiveServerPermissions,
    getServerPermissionContext,
    requireServerPermission
} from "./serverPermissionService.js";


// CREATE SERVER
export const createServer = async (serverData, userId) => {
    const server = await Server.create({
        name: serverData.name,
        description: serverData.description || "",
        icon: serverData.icon || "",
        owner: userId
    });

    try {
        await ServerMember.create({
            user: userId,
            server: server._id,
            role: "owner"
        });

        return await Server.findById(server._id)
            .populate("owner", "name username profileImage");

    } catch (error) {
        await Server.findByIdAndDelete(server._id);
        throw error;
    }
};

// JOIN SERVER
export const joinServer = async (serverId, userId) => {

    // 1. Check whether server exists
    const server = await Server.findById(serverId);

    if (!server) {
        throw new Error("SERVER_NOT_FOUND");
    }

    // 2. Check whether user already joined
    const existingMember = await ServerMember.findOne({
        user: userId,
        server: serverId
    });

    if (existingMember) {
        throw new Error("ALREADY_MEMBER");
    }

    // 3. Create membership
    const membership = await ServerMember.create({
        user: userId,
        server: serverId,
        role: "member"
    });

    return {
        server,
        membership
    };
};



// GET LOGGED-IN USER'S SERVERS
export const getUserServers = async (userId) => {
    const memberships = await ServerMember.find({
        user: userId
    })
        .populate("roles")
        .populate({
            path: "server",
            select: "name description icon owner createdAt",
            populate: {
                path: "owner",
                select: "name username profileImage"
            }
        })
        .sort({ joinedAt: -1 });

    // Remove memberships whose server no longer exists
    return memberships
        .filter((membership) => membership.server)
        .map((membership) => ({
            membershipId: membership._id,
            role: membership.role,
            joinedAt: membership.joinedAt,
            permissions: getEffectiveServerPermissions(
                membership.server,
                membership,
                userId
            ),
            server: membership.server
        }));
};



// GET SERVER DETAILS
export const getServerById = async (serverId, userId) => {
    const context = await getServerPermissionContext(serverId, userId);
    const server = await Server.findById(serverId)
        .populate("owner", "name username profileImage");

    if (!context.permissions.viewServer) {
        throw new Error("MISSING_PERMISSION:viewServer");
    }

    return {
        server,
        membership: context.membership,
        permissions: context.permissions
    };
};



// UPDATE SERVER
export const updateServer = async (serverId, userId, updateData) => {
    const { server } = await requireServerPermission(
        serverId,
        userId,
        "manageServer"
    );

    // 3. Update only the provided fields
    if (updateData.name !== undefined) {
        if (typeof updateData.name !== "string" || !updateData.name.trim()) {
            throw new Error("INVALID_SERVER_NAME");
        }

        server.name = updateData.name.trim();
    }

    if (updateData.description !== undefined) {
        server.description = updateData.description;
    }

    if (updateData.icon !== undefined) {
        server.icon = updateData.icon;
    }

    // 4. Save updated server
    await server.save();

    return await Server.findById(serverId)
        .populate("owner", "name username profileImage");
};



// LEAVE SERVER
export const leaveServer = async (serverId, userId) => {

    // 1. Check whether server exists
    const server = await Server.findById(serverId);

    if (!server) {
        throw new Error("SERVER_NOT_FOUND");
    }

    // 2. Find user's membership
    const membership = await ServerMember.findOne({
        user: userId,
        server: serverId
    });

    if (!membership) {
        throw new Error("NOT_SERVER_MEMBER");
    }

    // 3. Owner cannot leave their own server
    if (String(server.owner) === String(userId)) {
        throw new Error("OWNER_CANNOT_LEAVE");
    }

    // 4. Delete membership
    await ServerMember.findByIdAndDelete(membership._id);

    return true;
};




// GET SERVER MEMBERS
export const getServerMembers = async (serverId, userId) => {
    const context = await requireServerPermission(
        serverId,
        userId,
        "viewMembers"
    );

    // 3. Get all members and populate user and custom roles
    const members = await ServerMember.find({
        server: serverId
    })
        .populate("user", "name username email profileImage status")
        .populate("roles", "name permissions")
        .sort({ joinedAt: 1 });

    // 4. Return member details
    return members
        .filter((membership) => membership.user)
        .map((membership) => ({
            membershipId: membership._id,
            role: membership.role,
            roles: membership.roles,
            permissions: getEffectiveServerPermissions(
                context.server,
                membership,
                membership.user._id
            ),
            joinedAt: membership.joinedAt,
            user: {
                ...membership.user.toObject(),
                isSystemAdmin: isSystemAdminEmail(membership.user.email)
            }
        }));
};


// REMOVE SERVER MEMBER
export const removeServerMember = async (serverId, userId, targetUserId) => {
    const context = await requireServerPermission(
        serverId,
        userId,
        "manageMembers"
    );

    // 4. Prevent removing yourself
    if (userId === targetUserId) {
        throw new Error("CANNOT_REMOVE_SELF");
    }

    // 5. Find target user's membership
    const targetMembership = await ServerMember.findOne({
        user: targetUserId,
        server: serverId
    });

    if (!targetMembership) {
        throw new Error("TARGET_NOT_MEMBER");
    }

    // 6. Prevent removing server owner
    if (String(context.server.owner) === String(targetUserId)) {
        throw new Error("CANNOT_REMOVE_OWNER");
    }

    if (targetMembership.role === "admin" && !context.isOwner) {
        throw new Error("NOT_AUTHORIZED");
    }

    // 7. Delete target user's membership
    await ServerMember.findByIdAndDelete(targetMembership._id);

    return true;
};

export const setServerMemberRole = async (
    serverId,
    userId,
    targetUserId,
    role,
    userEmail
) => {
    const context = await getServerPermissionContext(serverId, userId);

    if (!context.isOwner && !isSystemAdminEmail(userEmail)) {
        throw new Error("NOT_AUTHORIZED");
    }

    if (!["admin", "member"].includes(role)) {
        throw new Error("INVALID_MEMBER_ROLE");
    }

    const targetMembership = await ServerMember.findOne({
        server: serverId,
        user: targetUserId
    });

    if (!targetMembership) {
        throw new Error("TARGET_NOT_MEMBER");
    }

    if (String(context.server.owner) === String(targetUserId)) {
        throw new Error("CANNOT_CHANGE_OWNER_ROLE");
    }

    targetMembership.role = role;
    await targetMembership.save();

    return targetMembership;
};


// DELETE SERVER
export const deleteServer = async (serverId, userId) => {

    // 1. Check whether server exists
    const server = await Server.findById(serverId);

    if (!server) {
        throw new Error("SERVER_NOT_FOUND");
    }

    // Server deletion is reserved for the owner.
    if (String(server.owner) !== String(userId)) {
        throw new Error("NOT_AUTHORIZED");
    }

    // 3. Delete all server memberships
    await ServerMember.deleteMany({
        server: serverId
    });

    // 4. Delete the server
    await Server.findByIdAndDelete(serverId);

    return true;
};

