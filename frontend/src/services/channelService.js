
import API from "./axiosInstance";

// Create channel
export const createChannel = async (serverId, channelData) => {
    const response = await API.post(
        `/servers/${serverId}/channels`,
        channelData
    );

    return response.data;
};

// Get all channels in a server
export const getAllChannels = async (serverId) => {
    const response = await API.get(
        `/servers/${serverId}/channels`
    );

    return response.data;
};

// Get channel by ID
export const getChannelById = async (channelId) => {
    const response = await API.get(
        `/channels/${channelId}`
    );

    return response.data;
};

// Update channel
export const updateChannel = async (channelId, channelData) => {
    const response = await API.put(
        `/channels/${channelId}`,
        channelData
    );

    return response.data;
};

// Delete channel
export const deleteChannel = async (channelId) => {
    const response = await API.delete(
        `/channels/${channelId}`
    );

    return response.data;
};
