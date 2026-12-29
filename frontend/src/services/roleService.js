
import API from "./axiosInstance";

// Create a role
export const createRole = async (serverId, roleData) => {
    const response = await API.post(`/servers/${serverId}/roles`, roleData);
    return response.data;
};

// Get all roles in a server
export const getServerRoles = async (serverId) => {
    const response = await API.get(`/servers/${serverId}/roles`);
    return response.data;
};

// Update a role
export const updateRole = async (roleId, roleData) => {
    const response = await API.put(`/roles/${roleId}`, roleData);
    return response.data;
};

// Delete a role
export const deleteRole = async (roleId) => {
    const response = await API.delete(`/roles/${roleId}`);
    return response.data;
};

// Assign a role to a member
export const assignRole = async (serverId, userId, roleId) => {
    const response = await API.post(
        `/servers/${serverId}/members/${userId}/roles`,
        { roleId }
    );
    return response.data;
};

// Remove a role from a member
export const removeRole = async (serverId, userId, roleId) => {
    const response = await API.delete(
        `/servers/${serverId}/members/${userId}/roles/${roleId}`
    );
    return response.data;
};
