
import API from "./axiosInstance";

// CREATE INVITATION
export const createInvite = async (serverId, inviteData = {}) => {
    const response = await API.post(
        `/servers/${serverId}/invites`,
        inviteData
    );

    return response.data;
};

// GET SERVER INVITATIONS
export const getServerInvites = async (serverId) => {
    const response = await API.get(
        `/servers/${serverId}/invites`
    );

    return response.data;
};

// VALIDATE INVITATION
export const validateInvite = async (token) => {
    const response = await API.get(
        `/invites/${token}`
    );

    return response.data;
};

// JOIN SERVER USING INVITATION
export const joinServerWithInvite = async (code) => {
    const response = await API.post(
        `/invites/${code}/join`
    );

    return response.data;
};

// REVOKE INVITATION
export const revokeInvite = async (inviteId) => {
    const response = await API.delete(
        `/invites/${inviteId}`
    );

    return response.data;
};
