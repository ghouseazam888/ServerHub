
import {
    getNotifications,
    markNotificationAsRead,
    markAllNotificationsAsRead
} from "../services/notificationService.js";


// GET user notifications
export const getNotificationsController = async (req, res) => {
    try {

        const notifications = await getNotifications(req.user.userId);

        return res.status(200).json({
            success: true,
            count: notifications.length,
            notifications
        });

    } catch (error) {

        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// PUT mark one notification as read
export const markNotificationAsReadController = async (req, res) => {
    try {

        const notification = await markNotificationAsRead(
            req.params.id,
            req.user.userId
        );

        return res.status(200).json({
            success: true,
            message: "Notification marked as read",
            notification
        });

    } catch (error) {

        return res.status(404).json({
            success: false,
            message: error.message
        });
    }
};


// PUT mark all notifications as read
export const markAllNotificationsAsReadController = async (req, res) => {
    try {

        const count = await markAllNotificationsAsRead(req.user.userId);

        return res.status(200).json({
            success: true,
            message: "All notifications marked as read",
            modifiedCount: count
        });

    } catch (error) {

        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};
