
import UserAvatar from "./UserAvatar";

const TopHeader = ({
    user,
    unreadCount = 0,
    onNotificationClick,
    onLogout
}) => {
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

                    <UserAvatar user={user} />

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
