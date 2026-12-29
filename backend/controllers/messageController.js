
import {
    getChannelMessages,
    sendChannelMessage,
    editMessage,
    deleteMessage,
    getConversations,
    createOrGetConversation,
    getDirectMessages,
    sendDirectMessage
} from "../services/messageService.js";

import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";

import {
    createNotification
} from "../services/notificationService.js";


// 1. GET CHANNEL MESSAGES
export const getChannelMessagesController = async (req, res) => {
    try {
        const { messages, hasMore } = await getChannelMessages(
            req.params.id,
            req.user.userId,
            {
                before: req.query.before,
                beforeId: req.query.beforeId
            }
        );

        res.status(200).json({
            success: true,
            count: messages.length,
            messages,
            hasMore
        });

    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};


// 2. SEND CHANNEL MESSAGE
export const sendChannelMessageController = async (req, res) => {
    try {
        const message = await sendChannelMessage(
            req.params.id,
            req.user.userId,
            req.body.content
        );

        res.status(201).json({
            success: true,
            message: "Message sent successfully",
            data: message
        });

    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};


// 3. EDIT MESSAGE
export const editMessageController = async (req, res) => {
    try {
        const message = await editMessage(
            req.params.id,
            req.user.userId,
            req.body.content
        );

        const io = req.app.get("io");
        if (io && message.channel) {
            io.to(`channel:${message.channel}`).emit(
                "channel_message_edited",
                {
                    channelId: String(message.channel),
                    message
                }
            );
        } else if (io && message.conversation) {
            io.to(`conversation:${message.conversation}`).emit(
                "direct_message_edited",
                {
                    conversationId: String(message.conversation),
                    message
                }
            );
        }

        res.status(200).json({
            success: true,
            message: "Message updated successfully",
            data: message
        });

    } catch (error) {
        const isForbidden =
            error.message.startsWith("You can only") ||
            error.message.startsWith("MISSING_PERMISSION:") ||
            error.message === "NOT_SERVER_MEMBER" ||
            error.message === "PRIVATE_CHANNEL_ACCESS_DENIED" ||
            error.message === "You are not part of this conversation";

        res.status(isForbidden ? 403 : 400).json({
            success: false,
            message: error.message
        });
    }
};


// 4. DELETE MESSAGE
export const deleteMessageController = async (req, res) => {
    try {
        const targetMessage = await Message.findById(req.params.id)
            .select("channel conversation");

        await deleteMessage(
            req.params.id,
            req.user.userId
        );

        const io = req.app.get("io");
        if (io && targetMessage?.channel) {
            io.to(`channel:${targetMessage.channel}`).emit(
                "channel_message_deleted",
                {
                    channelId: String(targetMessage.channel),
                    messageId: req.params.id
                }
            );
        } else if (io && targetMessage?.conversation) {
            io.to(`conversation:${targetMessage.conversation}`).emit(
                "direct_message_deleted",
                {
                    conversationId: String(targetMessage.conversation),
                    messageId: req.params.id
                }
            );
        }

        res.status(200).json({
            success: true,
            message: "Message deleted successfully"
        });

    } catch (error) {
        res.status(
            error.message.startsWith("MISSING_PERMISSION:") ||
            error.message === "NOT_SERVER_MEMBER" ||
            error.message === "PRIVATE_CHANNEL_ACCESS_DENIED" ||
            error.message === "You are not part of this conversation" ||
            error.message === "You can only delete your own messages" ? 403 : 400
        ).json({
            success: false,
            message: error.message
        });
    }
};


// 5. GET CONVERSATIONS
export const getConversationsController = async (req, res) => {
    try {
        const conversations = await getConversations(
            req.user.userId
        );

        res.status(200).json({
            success: true,
            count: conversations.length,
            conversations
        });

    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};


// 6. CREATE OR GET CONVERSATION
export const createOrGetConversationController = async (req, res) => {
    try {
        const conversation = await createOrGetConversation(
            req.user.userId,
            req.body.receiverId
        );

        res.status(200).json({
            success: true,
            message: "Conversation retrieved successfully",
            conversation
        });

    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};


// 7. GET DIRECT MESSAGES
export const getDirectMessagesController = async (req, res) => {
    try {
        const { messages, hasMore } = await getDirectMessages(
            req.params.id,
            req.user.userId,
            {
                before: req.query.before,
                beforeId: req.query.beforeId
            }
        );

        res.status(200).json({
            success: true,
            count: messages.length,
            messages,
            hasMore
        });

    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};


// 8. SEND DIRECT MESSAGE
export const sendDirectMessageController = async (req, res) => {
    try {

        const senderId = req.user.userId;
        const conversationId = req.params.id;

        // Save direct message
        const message = await sendDirectMessage(
            conversationId,
            senderId,
            req.body.content
        );

        // Find conversation participants
        const conversation = await Conversation.findById(
            conversationId
        );

        // Find the receiver
        const receiverId = conversation.participants.find(
            participant =>
                participant.toString() !== senderId.toString()
        );

        // Get Socket.IO instance
        const io = req.app.get("io");

        if (io) {
            const messageRecipients = io.to(`conversation:${conversationId}`);

            if (receiverId) {
                messageRecipients
                    .to(`user:${receiverId}`)
                    .emit("new_direct_message", message);
            } else {
                messageRecipients.emit("new_direct_message", message);
            }
        }

        // Create notification for receiver
        if (receiverId && io) {

            await createNotification(io, {
                userId: receiverId,
                type: "message",
                title: "New Direct Message",
                message: `${message.sender.name} sent you a message`
            });
        }

        return res.status(201).json({
            success: true,
            message: "Direct message sent successfully",
            data: message
        });

    } catch (error) {

        return res.status(400).json({
            success: false,
            message: error.message
        });
    }
};
