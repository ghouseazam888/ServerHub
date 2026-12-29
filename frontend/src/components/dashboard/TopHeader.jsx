
import { useState } from "react";

const TopHeader = ({
    user,
    unreadCount = 0,
    onNotificationClick,
    onLogout
}) => {
    const [failedImageUrl, setFailedImageUrl] = useState("");
    const showProfileImage =
        user?.profileImage && user.profileImage !== failedImageUrl;

    return (
        <header className="top-header">

            <div>
                <span>SERVERHUB WORKSPACE</span>
            </div>

            <div className="top-header-right">

                <button
                    type="button"
                    className="notification-bell"
                    onClick={onNotificationClick}
                    title="Notifications"
                >
                    <span className="bell-icon">🔔</span>

                    {unreadCount > 0 && (
                        <span className="notification-badge">
                            {unreadCount > 99 ? "99+" : unreadCount}
                        </span>
                    )}
                </button>

                <div className="top-user">

                    <div className="user-avatar" aria-label={user?.name}>
                        <span>{user?.name?.charAt(0).toUpperCase()}</span>
                        {showProfileImage && (
                            <img
                                src={user.profileImage}
                                alt=""
                                onError={() =>
                                    setFailedImageUrl(user.profileImage)
                                }
                            />
                        )}
                    </div>

                    <strong>{user?.name}</strong>

                </div>

                <button
                    type="button"
                    className="top-header-logout"
                    onClick={onLogout}
                >
                    Log out
                </button>

            </div>

        </header>
    );
};

export default TopHeader;
