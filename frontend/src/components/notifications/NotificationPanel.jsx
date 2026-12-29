
import { useEffect, useState } from "react";

import socket from "../../socket/socket";

import {
    getNotifications,
    markNotificationAsRead,
    markAllNotificationsAsRead
} from "../../services/notificationService";

const NotificationPanel = ({ onUnreadCountChange }) => {

    const [notifications, setNotifications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [updating, setUpdating] = useState(false);

    // Fetch notifications
    const fetchNotifications = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await getNotifications();

            setNotifications(response.notifications || []);

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to load notifications."
            );
        } finally {
            setLoading(false);
        }
    };

    // Load notifications and listen for real-time updates
    useEffect(() => {

        let active = true;

        const handleNewNotification = (notification) => {

            if (!active) return;

            setNotifications((previous) => {

                const alreadyExists = previous.some(
                    (item) => item._id === notification._id
                );

                if (alreadyExists) return previous;

                return [notification, ...previous];
            });
        };

        socket.on("notification_received", handleNewNotification);

        if (!socket.connected) {
            socket.connect();
        }

        fetchNotifications();

        return () => {
            active = false;

            socket.off(
                "notification_received",
                handleNewNotification
            );
        };

    }, []);

    // Calculate unread count
    const unreadCount = notifications.filter(
        (notification) => !notification.isRead
    ).length;

    // Send unread count to Dashboard
    useEffect(() => {
        onUnreadCountChange?.(unreadCount);
    }, [unreadCount, onUnreadCountChange]);

    // Mark one notification as read
    const handleMarkAsRead = async (notificationId) => {
        try {
            setUpdating(true);
            setError("");

            await markNotificationAsRead(notificationId);

            setNotifications((previous) =>
                previous.map((notification) =>
                    notification._id === notificationId
                        ? { ...notification, isRead: true }
                        : notification
                )
            );

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to update notification."
            );
        } finally {
            setUpdating(false);
        }
    };

    // Mark all notifications as read
    const handleMarkAllAsRead = async () => {
        try {
            setUpdating(true);
            setError("");

            await markAllNotificationsAsRead();

            setNotifications((previous) =>
                previous.map((notification) => ({
                    ...notification,
                    isRead: true
                }))
            );

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to mark all notifications as read."
            );
        } finally {
            setUpdating(false);
        }
    };

    const formatDate = (date) => {

        if (!date || isNaN(new Date(date).getTime())) {
            return "Date unavailable";
        }

        return new Date(date).toLocaleString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
    };

    return (
        <div className="notification-panel">

            <div className="content-heading">
                <div>
                    <h2>Notifications</h2>
                    <p>
                        Stay updated with your ServerHub activities.
                    </p>
                </div>

                <span className="member-count">
                    {unreadCount} Unread
                </span>
            </div>

            {error && (
                <p className="dashboard-error">{error}</p>
            )}

            <div className="notification-actions">
                <button
                    type="button"
                    onClick={handleMarkAllAsRead}
                    disabled={updating || unreadCount === 0}
                >
                    Mark All as Read
                </button>
            </div>

            {loading ? (
                <p>Loading notifications...</p>
            ) : notifications.length === 0 ? (

                <div className="empty-servers">
                    <h3>No notifications</h3>
                    <p>You are all caught up!</p>
                </div>

            ) : (

                <div className="notification-list">

                    {notifications.map((notification) => (

                        <div
                            className={`notification-card ${
                                notification.isRead ? "read" : "unread"
                            }`}
                            key={notification._id}
                        >

                            <div className="notification-card-content">

                                <div className="notification-card-header">
                                    <h3>{notification.title}</h3>

                                    {!notification.isRead && (
                                        <span className="unread-indicator">
                                            New
                                        </span>
                                    )}
                                </div>

                                <p>{notification.message}</p>

                                <small>
                                    {formatDate(
                                        notification.createdAt ||
                                        notification.updatedAt
                                    )}
                                </small>

                            </div>

                            {!notification.isRead && (
                                <button
                                    type="button"
                                    onClick={() =>
                                        handleMarkAsRead(notification._id)
                                    }
                                    disabled={updating}
                                >
                                    Mark as Read
                                </button>
                            )}

                        </div>

                    ))}

                </div>

            )}

        </div>
    );
};

export default NotificationPanel;
