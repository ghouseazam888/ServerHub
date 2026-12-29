
const TopHeader = ({
    user,
    unreadCount = 0,
    onNotificationClick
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

                    <div className="user-avatar">
                        {user?.name?.charAt(0).toUpperCase()}
                    </div>

                    <strong>{user?.name}</strong>

                </div>

            </div>

        </header>
    );
};

export default TopHeader;
