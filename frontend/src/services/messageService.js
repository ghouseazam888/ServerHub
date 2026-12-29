
import API from "./axiosInstance";

// Get a page of channel messages
export const getChannelMessages = async (channelId, cursor) => {
    const response = await API.get(
        `/channels/${channelId}/messages`,
        {
            params: cursor
                ? {
                    before: cursor.createdAt,
                    beforeId: cursor._id
                }
                : undefined
        }
    );

    return response.data;
};

// Send a channel message using REST API
export const sendChannelMessage = async (channelId, content) => {
    const response = await API.post(
        `/channels/${channelId}/messages`,
        { content }
    );

    return response.data;
};

// Edit a message
export const editMessage = async (messageId, content) => {
    const response = await API.put(
        `/messages/${messageId}`,
        { content }
    );

    return response.data;
};

// Delete a message
export const deleteMessage = async (messageId) => {
    const response = await API.delete(
        `/messages/${messageId}`
    );

    return response.data;
};

// Get all conversations of the logged-in user
export const getConversations = async () => {
    const response = await API.get("/conversations");
    return response.data;
};

// Create a conversation or get an existing conversation
export const createOrGetConversation = async (receiverId) => {
    const response = await API.post("/conversations", {
        receiverId
    });

    return response.data;
};

// Get a page of conversation messages
export const getDirectMessages = async (conversationId, cursor) => {
    const response = await API.get(
        `/conversations/${conversationId}/messages`,
        {
            params: cursor
                ? {
                    before: cursor.createdAt,
                    beforeId: cursor._id
                }
                : undefined
        }
    );

    return response.data;
};

// Send a message to a conversation
export const sendDirectMessage = async (conversationId, content) => {
    const response = await API.post(
        `/conversations/${conversationId}/messages`,
        { content }
    );

    return response.data;
};