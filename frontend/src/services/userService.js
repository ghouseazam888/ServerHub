
import API from "./axiosInstance";

// Get user information
export const getUserById = async (userId) => {
    const response = await API.get(`/users/${userId}`);
    return response.data;
};

// Update logged-in user's profile
export const updateUserProfile = async (profileData) => {
    const response = await API.put("/users/profile", profileData);
    return response.data;
};

// Get user's joined servers
export const getUserServers = async (userId) => {
    const response = await API.get(`/users/${userId}/servers`);
    return response.data;
};

// Search registered users
export const searchUsers = async (query) => {
    const response = await API.get("/users/search", {
        params: { query }
    });
    return response.data;
};
