
import API from "./axiosInstance";

// Get all servers of logged-in user
export const getUserServers = async () => {
    const response = await API.get("/servers");
    return response.data;
};

// Create server
export const createServer = async (serverData) => {
    const response = await API.post("/servers", serverData);
    return response.data;
};

// Update server
export const updateServer = async (serverId, serverData) => {
    const response = await API.put(
        `/servers/${serverId}`,
        serverData
    );
    return response.data;
};

// Delete server
export const deleteServer = async (serverId) => {
    const response = await API.delete(`/servers/${serverId}`);
    return response.data;
};

// Get all members of a server
export const getServerMembers = async (serverId) => {
    const response = await API.get(`/servers/${serverId}/members`);
    return response.data;
};

// Remove a member from a server
export const removeServerMember = async (serverId, userId) => {
    const response = await API.delete(
        `/servers/${serverId}/members/${userId}`
    );
    return response.data;
};

// Assign or revoke built-in administrator privileges (owner only)
export const setServerMemberRole = async (serverId, userId, role) => {
    const response = await API.patch(
        `/servers/${serverId}/members/${userId}/role`,
        { role }
    );
    return response.data;
};
