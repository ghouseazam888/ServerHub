
import Notification from "../models/Notification.js";

// Get logged-in user's notifications
export const getNotifications = async (userId) => {

    const notifications = await Notification.find({
        user: userId
    }).sort({ createdAt: -1 });

    return notifications;
};


// Create notification and send real-time event
export const createNotification = async (io, data) => {

    const {
        userId,
        type,
        title,
        message
    } = data;

    // Save notification in MongoDB
    const notification = await Notification.create({
        user: userId,
        type,
        title,
        message
    });

    // Send notification to the user's personal room
    io.to(`user:${userId}`).emit(
        "notification_received",
        notification
    );

    return notification;
};


// Mark one notification as read
export const markNotificationAsRead = async (notificationId, userId) => {

    const notification = await Notification.findOne({
        _id: notificationId,
        user: userId
    });

    if (!notification) {
        throw new Error("Notification not found");
    }

    notification.isRead = true;

    await notification.save();

    return notification;
};


// Mark all notifications as read
export const markAllNotificationsAsRead = async (userId) => {

    const result = await Notification.updateMany(
        {
            user: userId,
            isRead: false
        },
        {
            $set: { isRead: true }
        }
    );

    return result.modifiedCount;
};
