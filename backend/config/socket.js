
import { Server } from "socket.io";
import mongoose from "mongoose";

import { verifyAccessToken } from "../utils/tokenUtils.js";
import { getCorsOptions } from "./corsConfig.js";
import Conversation from "../models/Conversation.js";
import User from "../models/userModel.js";
import { getPlatformSettings } from "../services/platformSettingsService.js";
import { isSystemAdminEmail } from "../utils/systemAdmin.js";
import {
    requireChannelPermission,
    requireServerPermission
} from "../services/serverPermissionService.js";

import {
    sendChannelMessage,
    sendDirectMessage,
    markMessageDelivered,
    markMessagesAsRead
} from "../services/messageService.js";

import {
    createNotification
} from "../services/notificationService.js";

// Read the access token from browser cookies when no handshake token is supplied.
const getAccessToken = (cookieHeader) => {

    if (!cookieHeader) {
        return null;
    }

    const cookies = cookieHeader.split(";");

    const accessCookie = cookies.find((cookie) =>
        cookie.trim().startsWith("accessToken=")
    );

    if (!accessCookie) {
        return null;
    }

    return decodeURIComponent(
        accessCookie.trim().substring("accessToken=".length)
    );
};

const initSocket = (httpServer) => {

    const io = new Server(httpServer, {
        cors: getCorsOptions()
    });

    // SOCKET AUTHENTICATION
    io.use(async (socket, next) => {

        try {

            const cookieHeader = socket.handshake.headers.cookie;
            const token =
                socket.handshake.auth?.accessToken ||
                getAccessToken(cookieHeader);

            if (!token) {
                return next(new Error("Authentication required"));
            }

            const decoded = verifyAccessToken(token);
            const user = await User.findById(decoded.userId)
                .select("name username email profileImage isActive showOnlineStatus")
                .lean();

            if (!user || !user.isActive) {
                return next(new Error("Account is inactive"));
            }

            const isSystemAdmin = isSystemAdminEmail(user.email);
            const settings = await getPlatformSettings();

            if (settings.maintenanceMode && !isSystemAdmin) {
                return next(new Error("ServerHub is under maintenance"));
            }

            socket.userId = decoded.userId;
            socket.data.userId = decoded.userId;
            socket.data.email = user.email;
            socket.data.displayName = user.name || user.username || "Member";
            socket.data.profileImage = user.profileImage || "";
            socket.data.isSystemAdmin = isSystemAdmin;
            socket.data.showOnlineStatus = user.showOnlineStatus !== false;

            next();

        } catch (error) {

            next(new Error("Invalid or expired access token"));
        }
    });

    const activeUserSockets = new Map();

    io.on("connection", (socket) => {

        console.log(`User connected: ${socket.userId}`);

        // PERSONAL USER ROOM
        const userRoom = `user:${socket.userId}`;
        const userId = socket.userId.toString();
        const userSockets = activeUserSockets.get(userId) || new Set();
        const isFirstConnection = userSockets.size === 0;
        userSockets.add(socket.id);
        activeUserSockets.set(userId, userSockets);
        socket.join(userRoom);

        if (isFirstConnection && socket.data.showOnlineStatus) {
            io.emit("user_online", { userId: socket.userId });
        }

        // JOIN SERVER ROOM
        socket.on("join_server", async (data) => {

            try {

                const { serverId } = data || {};

                if (!mongoose.Types.ObjectId.isValid(serverId)) {
                    return socket.emit("socket_error", {
                        message: "Invalid server ID"
                    });
                }

                await requireServerPermission(
                    serverId,
                    socket.userId,
                    "viewServer"
                );

                const roomName = `server:${serverId}`;

                const existingSockets = await io.in(roomName).fetchSockets();

                const alreadyOnline = existingSockets.some(
                    (connectedSocket) =>
                        connectedSocket.data.userId?.toString() ===
                        socket.userId.toString()
                );

                await socket.join(roomName);

                if (!alreadyOnline && socket.data.showOnlineStatus !== false) {

                    socket.to(roomName).emit("user_online", {
                        userId: socket.userId
                    });
                }

                socket.emit("server_joined", {
                    success: true,
                    message: "Joined server room successfully",
                    serverId
                });

            } catch (error) {

                socket.emit("socket_error", {
                    message: error.message
                });
            }
        });

        // JOIN CHANNEL ROOM
        socket.on("join_channel", async (data) => {

            try {

                const { channelId } = data || {};

                if (!mongoose.Types.ObjectId.isValid(channelId)) {
                    return socket.emit("socket_error", {
                        message: "Invalid channel ID"
                    });
                }

                await requireChannelPermission(
                    channelId,
                    socket.userId,
                    "viewChannels"
                );

                await socket.join(`channel:${channelId}`);
                socket.emit("channel_joined", {
                    success: true,
                    message: "Joined channel room successfully",
                    channelId
                });

                // Mark existing messages as read when opening channel
                const result = await markMessagesAsRead(
                    channelId,
                    socket.userId,
                    "channel"
                );

                if (result.updatedCount > 0) {
                    io.to(`channel:${channelId}`).emit(
                        "message_receipt_updated",
                        {
                            chatId: channelId,
                            chatType: "channel",
                            userId: socket.userId,
                            receiptType: "read"
                        }
                    );
                }

            } catch (error) {

                socket.emit("socket_error", {
                    message: error.message
                });
            }
        });

        // LEAVE CHANNEL ROOM
        socket.on("leave_channel", async (data) => {

            try {

                const { channelId } = data || {};

                if (!mongoose.Types.ObjectId.isValid(channelId)) {
                    return socket.emit("socket_error", {
                        message: "Invalid channel ID"
                    });
                }

                await socket.leave(`channel:${channelId}`);

                socket.emit("channel_left", {
                    success: true,
                    message: "Left channel room successfully",
                    channelId
                });

            } catch (error) {

                socket.emit("socket_error", {
                    message: error.message
                });
            }
        });

        // JOIN VOICE CHANNEL
        socket.on("join_voice_channel", async (data) => {
            try {
                const { channelId } = data || {};

                if (!mongoose.Types.ObjectId.isValid(channelId)) {
                    return socket.emit("socket_error", {
                        message: "Invalid channel ID"
                    });
                }

                const { channel } = await requireChannelPermission(
                    channelId,
                    socket.userId,
                    "viewChannels"
                );

                if (channel.type !== "voice") {
                    return socket.emit("socket_error", {
                        message: "Voice channel not found"
                    });
                }

                const user = await User.findById(socket.userId)
                    .select("name username profileImage")
                    .lean();
                socket.data.displayName =
                    user?.name || user?.username || "Member";
                socket.data.profileImage = user?.profileImage || "";

                const roomName = `voice:${channelId}`;
                await socket.join(roomName);

                const sockets = await io.in(roomName).fetchSockets();
                const participants = sockets
                    .filter((voiceSocket) => voiceSocket.id !== socket.id)
                    .map((voiceSocket) => ({
                        socketId: voiceSocket.id,
                        userId: voiceSocket.data.userId,
                        name: voiceSocket.data.displayName || "Member",
                        profileImage: voiceSocket.data.profileImage || ""
                    }));

                socket.emit("voice_joined", { channelId, participants });
                socket.to(roomName).emit("voice_participant_joined", {
                    channelId,
                    socketId: socket.id,
                    userId: socket.userId,
                    name: socket.data.displayName,
                    profileImage: socket.data.profileImage
                });
            } catch (error) {
                socket.emit("socket_error", {
                    message: error.message
                });
            }
        });

        // LEAVE VOICE CHANNEL
        socket.on("leave_voice_channel", async (data) => {
            const { channelId } = data || {};
            if (!channelId) return;

            const roomName = `voice:${channelId}`;
            await socket.leave(roomName);
            socket.to(roomName).emit("voice_participant_left", {
                channelId,
                socketId: socket.id,
                userId: socket.userId
            });
        });

        const relayVoiceSignal = (eventName, data) => {
            const { channelId, targetSocketId } = data || {};
            if (!channelId || !targetSocketId) return;

            if (socket.rooms.has(`voice:${channelId}`)) {
                io.to(targetSocketId).emit(eventName, {
                    ...data,
                    fromSocketId: socket.id
                });
            }
        };

        socket.on("voice_offer", (data) =>
            relayVoiceSignal("voice_offer", data)
        );
        socket.on("voice_answer", (data) =>
            relayVoiceSignal("voice_answer", data)
        );
        socket.on("voice_ice_candidate", (data) =>
            relayVoiceSignal("voice_ice_candidate", data)
        );

        // SEND CHANNEL MESSAGE
        socket.on("send_channel_message", async (data) => {

            try {

                const { channelId, content } = data || {};

                if (!mongoose.Types.ObjectId.isValid(channelId)) {
                    return socket.emit("socket_error", {
                        message: "Invalid channel ID"
                    });
                }

                const roomName = `channel:${channelId}`;

                if (!socket.rooms.has(roomName)) {
                    return socket.emit("socket_error", {
                        message: "Join the channel before sending messages"
                    });
                }

                const message = await sendChannelMessage(
                    channelId,
                    socket.userId,
                    content
                );

                io.to(roomName).emit("new_channel_message", message);

            } catch (error) {

                socket.emit("socket_error", {
                    message: error.message
                });
            }
        });

        // TYPING INDICATOR - CHANNELS AND DIRECT MESSAGES
        socket.on("typing", async (data) => {

            try {

                const { channelId, conversationId, isTyping } = data || {};

                let roomName;
                let chatType;
                let chatId;
                let recipientId;

                if (channelId) {

                    if (!mongoose.Types.ObjectId.isValid(channelId)) {
                        return socket.emit("socket_error", {
                            message: "Invalid channel ID"
                        });
                    }

                    roomName = `channel:${channelId}`;
                    chatType = "channel";
                    chatId = channelId;

                } else if (conversationId) {

                    if (!mongoose.Types.ObjectId.isValid(conversationId)) {
                        return socket.emit("socket_error", {
                            message: "Invalid conversation ID"
                        });
                    }

                    const conversation = await Conversation.findOne({
                        _id: conversationId,
                        participants: socket.userId
                    });

                    if (!conversation) {
                        return socket.emit("socket_error", {
                            message: "Conversation access denied"
                        });
                    }

                    roomName = `conversation:${conversationId}`;
                    chatType = "conversation";
                    chatId = conversationId;
                    recipientId = conversation.participants.find(
                        participant =>
                            participant.toString() !== socket.userId.toString()
                    );

                } else {

                    return socket.emit("socket_error", {
                        message: "Channel ID or conversation ID is required"
                    });
                }

                const typingEvent = {
                    userId: socket.userId,
                    chatId,
                    chatType,
                    channelId: chatType === "channel" ? chatId : undefined,
                    conversationId: chatType === "conversation" ? chatId : undefined,
                    isTyping: Boolean(isTyping)
                };

                if (chatType === "conversation" && recipientId) {
                    io.to(roomName)
                        .to(`user:${recipientId}`)
                        .emit("user_typing", typingEvent);
                    return;
                }

                if (!socket.rooms.has(roomName)) {
                    if (!isTyping) return;

                    return socket.emit("socket_error", {
                        message: "Join the chat before sending typing status"
                    });
                }

                socket.to(roomName).emit("user_typing", typingEvent);

            } catch (error) {

                socket.emit("socket_error", {
                    message: error.message
                });
            }
        });

        // JOIN CONVERSATION ROOM
        socket.on("join_conversation", async (data) => {

            try {

                const { conversationId } = data || {};

                if (!mongoose.Types.ObjectId.isValid(conversationId)) {
                    return socket.emit("socket_error", {
                        message: "Invalid conversation ID"
                    });
                }

                const conversation = await Conversation.findOne({
                    _id: conversationId,
                    participants: socket.userId
                });

                if (!conversation) {
                    return socket.emit("socket_error", {
                        message: "Conversation not found or access denied"
                    });
                }

                await socket.join(`conversation:${conversationId}`);

                socket.emit("conversation_joined", {
                    success: true,
                    message: "Joined conversation room successfully",
                    conversationId
                });

                // Mark existing messages as read when opening conversation
                const result = await markMessagesAsRead(
                    conversationId,
                    socket.userId,
                    "conversation"
                );

                if (result.updatedCount > 0) {
                    const receiptRecipients = io.to(
                        `conversation:${conversationId}`
                    );
                    const senderId = conversation.participants.find(
                        participant =>
                            participant.toString() !== socket.userId.toString()
                    );
                    const receiptEvent = {
                        chatId: conversationId,
                        chatType: "conversation",
                        userId: socket.userId,
                        receiptType: "read"
                    };

                    if (senderId) {
                        receiptRecipients
                            .to(`user:${senderId}`)
                            .emit("message_receipt_updated", receiptEvent);
                    } else {
                        receiptRecipients.emit(
                            "message_receipt_updated",
                            receiptEvent
                        );
                    }
                }

            } catch (error) {

                socket.emit("socket_error", {
                    message: error.message
                });
            }
        });

        // LEAVE CONVERSATION ROOM
        socket.on("leave_conversation", async (data) => {

            try {

                const { conversationId } = data || {};

                if (!mongoose.Types.ObjectId.isValid(conversationId)) {
                    return socket.emit("socket_error", {
                        message: "Invalid conversation ID"
                    });
                }

                await socket.leave(`conversation:${conversationId}`);

            } catch (error) {

                socket.emit("socket_error", {
                    message: error.message
                });
            }
        });

        // SEND DIRECT MESSAGE
        socket.on("send_direct_message", async (data) => {

            try {

                const { conversationId, content } = data || {};

                if (!mongoose.Types.ObjectId.isValid(conversationId)) {
                    return socket.emit("socket_error", {
                        message: "Invalid conversation ID"
                    });
                }

                const roomName = `conversation:${conversationId}`;

                if (!socket.rooms.has(roomName)) {
                    return socket.emit("socket_error", {
                        message: "Join the conversation before sending messages"
                    });
                }

                const message = await sendDirectMessage(
                    conversationId,
                    socket.userId,
                    content
                );

                const conversation = await Conversation.findById(
                    conversationId
                );

                const receiverId = conversation.participants.find(
                    participant =>
                        participant.toString() !== socket.userId.toString()
                );

                const messageRecipients = io.to(roomName);

                if (receiverId) {
                    messageRecipients
                        .to(`user:${receiverId}`)
                        .emit("new_direct_message", message);
                } else {
                    messageRecipients.emit("new_direct_message", message);
                }

                if (receiverId) {

                    await createNotification(io, {
                        userId: receiverId,
                        type: "message",
                        title: "New Direct Message",
                        message: `${message.sender.name} sent you a message`
                    });
                }

                socket.emit("direct_message_sent", {
                    success: true,
                    message: "Direct message sent successfully",
                    data: message
                });

            } catch (error) {

                socket.emit("socket_error", {
                    message: error.message
                });
            }
        });

        // MESSAGE DELIVERED RECEIPT
        socket.on("message_delivered", async (data) => {

            try {

                const { messageId } = data || {};

                if (!mongoose.Types.ObjectId.isValid(messageId)) {
                    return socket.emit("socket_error", {
                        message: "Invalid message ID"
                    });
                }

                const message = await markMessageDelivered(
                    messageId,
                    socket.userId
                );

                io.to(`user:${message.sender}`).emit(
                    "message_receipt_updated",
                    {
                        messageId,
                        chatId: message.channel || message.conversation,
                        chatType: message.channel ? "channel" : "conversation",
                        userId: socket.userId,
                        receiptType: "delivered"
                    }
                );

            } catch (error) {

                socket.emit("socket_error", {
                    message: error.message
                });
            }
        });

        // MESSAGE READ RECEIPT
        socket.on("message_read", async (data) => {

            try {

                const { chatId, chatType } = data || {};

                if (!mongoose.Types.ObjectId.isValid(chatId)) {
                    return socket.emit("socket_error", {
                        message: "Invalid chat ID"
                    });
                }

                if (!["channel", "conversation"].includes(chatType)) {
                    return socket.emit("socket_error", {
                        message: "Invalid chat type"
                    });
                }

                const result = await markMessagesAsRead(
                    chatId,
                    socket.userId,
                    chatType
                );

                if (result.updatedCount > 0) {

                    const roomName = chatType === "channel"
                        ? `channel:${chatId}`
                        : `conversation:${chatId}`;

                    const receiptRecipients = io.to(roomName);
                    const receiptEvent = {
                        chatId,
                        chatType,
                        userId: socket.userId,
                        receiptType: "read"
                    };

                    if (chatType === "conversation") {
                        const conversation = await Conversation.findOne({
                            _id: chatId,
                            participants: socket.userId
                        });
                        const senderId = conversation?.participants.find(
                            participant =>
                                participant.toString() !== socket.userId.toString()
                        );

                        if (senderId) {
                            receiptRecipients
                                .to(`user:${senderId}`)
                                .emit("message_receipt_updated", receiptEvent);
                        } else {
                            receiptRecipients.emit(
                                "message_receipt_updated",
                                receiptEvent
                            );
                        }
                    } else {
                        receiptRecipients.emit(
                            "message_receipt_updated",
                            receiptEvent
                        );
                    }
                }

            } catch (error) {

                socket.emit("socket_error", {
                    message: error.message
                });
            }
        });

        // USER OFFLINE
        socket.on("disconnecting", async () => {

            try {
                const userId = socket.userId.toString();
                const userSockets = activeUserSockets.get(userId);
                userSockets?.delete(socket.id);
                const hasOtherConnections = Boolean(userSockets?.size);

                if (!hasOtherConnections) {
                    activeUserSockets.delete(userId);
                    if (socket.data.showOnlineStatus !== false) {
                        io.emit("user_offline", { userId: socket.userId });
                    }

                    try {
                        await User.findByIdAndUpdate(socket.userId, {
                            lastSeen: new Date()
                        });
                    } catch (error) {
                        console.error("Last-seen update failed:", error.message);
                    }
                }

                const voiceRooms = [...socket.rooms].filter(
                    (room) => room.startsWith("voice:")
                );

                for (const roomName of voiceRooms) {
                    socket.to(roomName).emit("voice_participant_left", {
                        channelId: roomName.substring("voice:".length),
                        socketId: socket.id,
                        userId: socket.userId
                    });
                }

                const serverRooms = [...socket.rooms].filter(
                    (room) => room.startsWith("server:")
                );

                for (const roomName of serverRooms) {

                    const remainingSockets = await io
                        .in(roomName)
                        .fetchSockets();

                    const anotherConnection = remainingSockets.some(
                        (connectedSocket) =>
                            connectedSocket.id !== socket.id &&
                            connectedSocket.data.userId?.toString() ===
                            socket.userId.toString()
                    );

                    if (
                        !anotherConnection &&
                        socket.data.showOnlineStatus !== false
                    ) {

                        socket.to(roomName).emit("user_offline", {
                            userId: socket.userId
                        });
                    }
                }

            } catch (error) {

                console.log("Presence error:", error.message);
            }
        });

        // DISCONNECT
        socket.on("disconnect", () => {

            console.log(`User disconnected: ${socket.userId}`);
        });

        const sendPresenceSnapshot = async () => {
            try {
                const connectedSockets = await io.fetchSockets();
                const onlineUserIds = [
                    ...new Set(
                        connectedSockets
                            .filter(
                                (connectedSocket) =>
                                    connectedSocket.data.showOnlineStatus !== false
                            )
                            .map((connectedSocket) =>
                                connectedSocket.data.userId?.toString()
                            )
                            .filter(Boolean)
                    )
                ];
                socket.emit("presence_snapshot", { userIds: onlineUserIds });
            } catch (error) {
                console.error("Presence snapshot failed:", error.message);
            }
        };
        void sendPresenceSnapshot();

    });

    return io;
};

export default initSocket;
