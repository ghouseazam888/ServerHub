
import Message from "../models/Message.js";
import Conversation from "../models/Conversation.js";
import Channel from "../models/Channel.js";
import ServerMember from "../models/serverMemberModel.js";
import User from "../models/userModel.js";

// Check channel access

const checkChannelAccess = async (channelId, userId) => {

    const channel = await Channel.findById(channelId);

    if (!channel) {
        throw new Error("Channel not found");
    }

    const member = await ServerMember.findOne({
        server: channel.server,
        user: userId
    });
    console.log("===== CHECK CHANNEL ACCESS =====");
console.log("Channel ID:", channelId);
console.log("User ID:", userId);
console.log("Membership Found:", member);
console.log("================================");
    if (!member) {
        throw new Error("You are not a member of this server");
    }

    // Public channels are accessible to all server members
    if (!channel.isPrivate) {
        return channel;
    }

    // Server owner and admin can access private channels
    if (["owner", "admin"].includes(member.role)) {
        return channel;
    }

    // Channel creator can access their private channel
    if (
        channel.createdBy &&
        channel.createdBy.toString() === userId.toString()
    ) {
        return channel;
    }

    // Check allowed roles
    const allowedRoles = channel.allowedRoles || [];

    if (allowedRoles.includes(member.role)) {
        return channel;
    }

    throw new Error("You do not have permission to access this channel");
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
export const getChannelMessages = async (channelId, userId) => {

    await checkChannelAccess(channelId, userId);

    const messages = await Message.find({
        channel: channelId
    })
        .populate("sender", "name username profileImage")
        .sort({ createdAt: 1 });

    return messages;
};


// 2. SEND CHANNEL MESSAGE
export const sendChannelMessage = async (channelId, userId, content) => {

    await checkChannelAccess(channelId, userId);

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

    if (message.sender.toString() !== userId.toString()) {
        throw new Error("You can only delete your own messages");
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
export const getDirectMessages = async (conversationId, userId) => {

    await checkConversationAccess(conversationId, userId);

    const messages = await Message.find({
        conversation: conversationId
    })
        .populate("sender", "name username profileImage")
        .sort({ createdAt: 1 });

    return messages;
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
