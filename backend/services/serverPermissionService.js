import Channel from "../models/Channel.js";
import Server from "../models/serverModel.js";
import ServerMember from "../models/serverMemberModel.js";

export const permissionDefaults = {
    viewServer: true,
    viewChannels: true,
    viewMembers: true,
    sendMessages: true,
    manageMessages: false,
    manageChannels: false,
    createChannels: false,
    deleteChannels: false,
    manageMembers: false,
    createInvites: false,
    manageRoles: false,
    manageServer: false
};

const adminPermissions = {
    ...permissionDefaults,
    manageChannels: true,
    createChannels: true,
    deleteChannels: true,
    manageMembers: true,
    createInvites: true
};

export const getEffectiveServerPermissions = (server, membership, userId) => {
    const ownerId = server.owner?._id || server.owner;
    const isOwner = String(ownerId) === String(userId);

    if (isOwner) {
        return Object.fromEntries(
            Object.keys(permissionDefaults).map((permission) => [
                permission,
                true
            ])
        );
    }

    const permissions = {
        ...(membership.role === "admin" ? adminPermissions : permissionDefaults)
    };

    for (const role of membership.roles || []) {
        if (!role) continue;
        for (const permission of Object.keys(permissionDefaults)) {
            if (role?.permissions?.[permission] === true) {
                permissions[permission] = true;
            }
        }
    }

    const restrictivePermissions = [
        "viewServer",
        "viewChannels",
        "viewMembers",
        "sendMessages"
    ];
    for (const permission of restrictivePermissions) {
        if (
            (membership.roles || []).some(
                (role) => role?.permissions?.[permission] === false
            )
        ) {
            permissions[permission] = false;
        }
    }

    return permissions;
};

export const getServerPermissionContext = async (serverId, userId) => {
    const server = await Server.findById(serverId);

    if (!server) {
        throw new Error("SERVER_NOT_FOUND");
    }

    const membership = await ServerMember.findOne({
        server: serverId,
        user: userId
    }).populate("roles");

    if (!membership) {
        throw new Error("NOT_SERVER_MEMBER");
    }

    return {
        server,
        membership,
        permissions: getEffectiveServerPermissions(server, membership, userId),
        isOwner: String(server.owner?._id || server.owner) === String(userId)
    };
};

export const requireServerPermission = async (
    serverId,
    userId,
    permission
) => {
    const context = await getServerPermissionContext(serverId, userId);

    if (!context.permissions[permission]) {
        throw new Error(`MISSING_PERMISSION:${permission}`);
    }

    return context;
};

export const canAccessPrivateChannel = (channel, context, userId) => {
    const assignedRoleIds = (context.membership.roles || []).map(
        (role) => role?._id
    ).filter(Boolean).map(String);

    return (
        context.isOwner ||
        context.membership.role === "admin" ||
        String(channel.createdBy) === String(userId) ||
        (channel.allowedRoles || []).some(
            (allowedRole) =>
                String(allowedRole) === context.membership.role ||
                assignedRoleIds.includes(String(allowedRole))
        )
    );
};

export const requireChannelPermission = async (
    channelId,
    userId,
    permission
) => {
    const channel = await Channel.findById(channelId);

    if (!channel) {
        throw new Error("CHANNEL_NOT_FOUND");
    }

    const context = await getServerPermissionContext(channel.server, userId);

    if (!context.permissions.viewServer || !context.permissions.viewChannels) {
        throw new Error("MISSING_PERMISSION:viewChannels");
    }

    if (channel.isPrivate) {
        if (!canAccessPrivateChannel(channel, context, userId)) {
            throw new Error("PRIVATE_CHANNEL_ACCESS_DENIED");
        }
    }

    if (permission && !context.permissions[permission]) {
        throw new Error(`MISSING_PERMISSION:${permission}`);
    }

    return { ...context, channel };
};
