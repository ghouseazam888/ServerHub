import API from "./axiosInstance";

// GET ALL NOTIFICATIONS
export const getNotifications = async () => {
    const response = await API.get("/notifications");
    return response.data;
};

// MARK SINGLE NOTIFICATION AS READ
export const markNotificationAsRead = async (notificationId) => {
    const response = await API.put(
        `/notifications/${notificationId}/read`
    );
    return response.data;
};

// MARK ALL NOTIFICATIONS AS READ
export const markAllNotificationsAsRead = async () => {
    const response = await API.put("/notifications/read-all");
    return response.data;
};