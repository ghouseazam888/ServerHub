
import Message from "../models/Message.js";
import Conversation from "../models/Conversation.js";
import User from "../models/userModel.js";
import mongoose from "mongoose";
import {
    requireChannelPermission
} from "./serverPermissionService.js";

const MESSAGE_PAGE_SIZE = 50;

const getMessagePage = async (filter, cursor = {}) => {
    const query = { ...filter };

    if (cursor.before || cursor.beforeId) {
        const beforeDate = new Date(cursor.before);

        if (
            !cursor.before ||
            Number.isNaN(beforeDate.getTime()) ||
            !mongoose.Types.ObjectId.isValid(cursor.beforeId)
        ) {
            throw new Error("Invalid message cursor");
        }

        query.$or = [
            { createdAt: { $lt: beforeDate } },
            { createdAt: beforeDate, _id: { $lt: cursor.beforeId } }
        ];
    }

    const fetchedMessages = await Message.find(query)
        .populate("sender", "name username profileImage")
        .sort({ createdAt: -1, _id: -1 })
        .limit(MESSAGE_PAGE_SIZE + 1);

    const hasMore = fetchedMessages.length > MESSAGE_PAGE_SIZE;

    return {
        messages: fetchedMessages
            .slice(0, MESSAGE_PAGE_SIZE)
            .reverse(),
        hasMore
    };
};

// Check channel access

const checkChannelAccess = async (
    channelId,
    userId,
    permission = "viewChannels"
) => {
    const { channel } = await requireChannelPermission(
        channelId,
        userId,
        permission
    );

    return channel;
};


// Check conversation access
const checkConversationAccess = async (conversationId, userId) => {

    const conversation = await Conversation.findById(conversationId);

    if (!conversation) {
        throw new Error("Conversation not found");
    }

    const isParticipant = conversation.participants.some(
        participant => participant.toString() === userId.toString()
    );

    if (!isParticipant) {
        throw new Error("You are not part of this conversation");
    }

    return conversation;
};


// 1. GET CHANNEL MESSAGES
export const getChannelMessages = async (channelId, userId, cursor) => {

    await checkChannelAccess(channelId, userId);

    return getMessagePage({ channel: channelId }, cursor);
};


// 2. SEND CHANNEL MESSAGE
export const sendChannelMessage = async (channelId, userId, content) => {

    await checkChannelAccess(channelId, userId, "sendMessages");

    if (!content || !content.trim()) {
        throw new Error("Message content is required");
    }

    const message = await Message.create({
        channel: channelId,
        sender: userId,
        content: content.trim()
    });

    return await message.populate(
        "sender",
        "name username profileImage"
    );
};


// 3. EDIT MESSAGE
export const editMessage = async (messageId, userId, content) => {

    const message = await Message.findById(messageId);

    if (!message) {
        throw new Error("Message not found");
    }

    if (message.sender.toString() !== userId.toString()) {
        throw new Error("You can only edit your own messages");
    }

    if (message.channel) {
        await checkChannelAccess(message.channel, userId);
    } else if (message.conversation) {
        await checkConversationAccess(message.conversation, userId);
    }

    if (!content || !content.trim()) {
        throw new Error("Message content is required");
    }

    message.content = content.trim();
    message.edited = true;

    await message.save();

    return await message.populate(
        "sender",
        "name username profileImage"
    );
};


// 4. DELETE MESSAGE
export const deleteMessage = async (messageId, userId) => {

    const message = await Message.findById(messageId);

    if (!message) {
        throw new Error("Message not found");
    }

    const isSender = message.sender.toString() === userId.toString();
    if (!isSender) {
        throw new Error("You can only delete your own messages");
    }

    if (message.channel) {
        await checkChannelAccess(message.channel, userId);
    } else if (message.conversation) {
        await checkConversationAccess(message.conversation, userId);
    }

    await Message.findByIdAndDelete(messageId);

    return true;
};


// 5. GET CONVERSATIONS
export const getConversations = async (userId) => {

    const conversations = await Conversation.find({
        participants: userId
    })
        .populate("participants", "name username profileImage")
        .sort({ updatedAt: -1 });

    return conversations;
};


// 6. CREATE OR GET CONVERSATION
export const createOrGetConversation = async (userId, receiverId) => {

    if (!receiverId) {
        throw new Error("Receiver ID is required");
    }

    if (userId.toString() === receiverId.toString()) {
        throw new Error("You cannot chat with yourself");
    }

    const receiver = await User.findById(receiverId);

    if (!receiver) {
        throw new Error("Receiver not found");
    }

    // Find an existing conversation between these two users
    const conversations = await Conversation.find({
        participants: userId
    });

    let conversation = null;

    for (const item of conversations) {

        if (
            item.participants.length === 2 &&
            item.participants.some(
                id => id.toString() === receiverId.toString()
            )
        ) {
            conversation = item;
            break;
        }
    }

    // Create a new conversation if one does not exist
    if (!conversation) {

        conversation = await Conversation.create({
            participants: [userId, receiverId]
        });
    }

    return await conversation.populate(
        "participants",
        "name username profileImage"
    );
};


// 7. GET DIRECT MESSAGES
export const getDirectMessages = async (conversationId, userId, cursor) => {

    await checkConversationAccess(conversationId, userId);

    return getMessagePage({ conversation: conversationId }, cursor);
};


// 8. SEND DIRECT MESSAGE
export const sendDirectMessage = async (conversationId, userId, content) => {

    const conversation = await checkConversationAccess(
        conversationId,
        userId
    );

    if (!content || !content.trim()) {
        throw new Error("Message content is required");
    }

    const message = await Message.create({
        conversation: conversationId,
        sender: userId,
        content: content.trim()
    });

    conversation.updatedAt = new Date();

    await conversation.save();

    return await message.populate(
        "sender",
        "name username profileImage"
    );
};



export const markMessageDelivered = async (messageId, userId) => {
    const message = await Message.findById(messageId);

    if (!message) {
        throw new Error("Message not found");
    }

    // Sender does not need a delivery receipt for their own message
    if (message.sender.toString() === userId.toString()) {
        return message;
    }

    // Check access
    if (message.channel) {
        await checkChannelAccess(message.channel, userId);
    } else if (message.conversation) {
        await checkConversationAccess(message.conversation, userId);
    }

    // Update atomically instead of using save()
    await Message.updateOne(
        {
            _id: messageId,
            "deliveredTo.user": { $ne: userId }
        },
        {
            $push: {
                deliveredTo: {
                    user: userId,
                    at: new Date()
                }
            }
        }
    );

    return await Message.findById(messageId);
};


export const markMessagesAsRead = async (chatId, userId, chatType) => {
    let query = {
        sender: { $ne: userId },
        "readBy.user": { $ne: userId }
    };

    if (chatType === "channel") {
        await checkChannelAccess(chatId, userId);
        query.channel = chatId;
    } else if (chatType === "conversation") {
        await checkConversationAccess(chatId, userId);
        query.conversation = chatId;
    } else {
        throw new Error("Invalid chat type");
    }

    // Update all unread messages atomically
    const result = await Message.updateMany(
        query,
        {
            $push: {
                readBy: {
                    user: userId,
                    at: new Date()
                }
            }
        }
    );

    return {
        chatId,
        chatType,
        userId,
        updatedCount: result.modifiedCount
    };
};
