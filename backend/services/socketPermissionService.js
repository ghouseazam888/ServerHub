import Channel from "../models/Channel.js";
import ServerMember from "../models/serverMemberModel.js";
import {
    canAccessPrivateChannel,
    getServerPermissionContext
} from "./serverPermissionService.js";

export const synchronizeServerSocketAccess = async (
    io,
    serverId,
    userId,
    memberRemoved = false
) => {
    const sockets = await io.in(`user:${userId}`).fetchSockets();
    if (sockets.length === 0) return;

    const context = memberRemoved
        ? null
        : await getServerPermissionContext(serverId, userId);
    const channels = await Channel.find({ server: serverId })
        .select("_id isPrivate createdBy allowedRoles")
        .lean();
    const serverRoom = `server:${serverId}`;
    const canViewServer = Boolean(context?.permissions.viewServer);
    const canViewChannels = Boolean(
        canViewServer && context.permissions.viewChannels
    );

    for (const socket of sockets) {
        if (!canViewServer) {
            await socket.leave(serverRoom);
        }

        for (const channel of channels) {
            const canAccessChannel =
                canViewChannels &&
                (!channel.isPrivate ||
                    canAccessPrivateChannel(channel, context, userId));

            if (canAccessChannel) continue;

            await socket.leave(`channel:${channel._id}`);

            const voiceRoom = `voice:${channel._id}`;
            if (socket.rooms.has(voiceRoom)) {
                io.to(voiceRoom).emit("voice_participant_left", {
                    channelId: String(channel._id),
                    socketId: socket.id,
                    userId
                });
                await socket.leave(voiceRoom);
            }
        }
    }
};

export const synchronizeServerSocketsAccess = async (io, serverId) => {
    const memberships = await ServerMember.find({ server: serverId })
        .select("user")
        .lean();

    for (const membership of memberships) {
        await synchronizeServerSocketAccess(
            io,
            serverId,
            membership.user
        );
    }
};
