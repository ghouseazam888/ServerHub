
const menuItems = [
    { name: "Dashboard", icon: "🏠" },
    { name: "My Servers", icon: "🖥️" },
    { name: "Create Server", icon: "➕" },
    { name: "Members", icon: "👥" },
    { name: "Direct Messages", icon: "✉️" },
    { name: "Invitations", icon: "🔗" },
    { name: "Join Server", icon: "➕" },
    { name: "Notifications", icon: "🔔" },
    { name: "My Profile", icon: "👤" },
    { name: "User Settings", icon: "⚙️" }
];

const Sidebar = ({ user, activeMenu, setActiveMenu, onLogout }) => {
    const visibleMenuItems = user?.isSystemAdmin
        ? [...menuItems, { name: "System Administrator", icon: "🛠️" }]
        : menuItems;

    return (
        <aside className="sidebar">

            {/* BRAND */}
            <div className="sidebar-brand">

                <div className="brand-icon">S</div>

                <h2 className="sidebar-text">ServerHub</h2>

            </div>

            {/* MENU */}
            <div className="sidebar-menu">

                <p className="sidebar-label sidebar-text">
                    WORKSPACE
                </p>

                {visibleMenuItems.map((item) => (

                    <button
                        key={item.name}
                        title={item.name}
                        className={`sidebar-link ${
                            activeMenu === item.name ? "active" : ""
                        }`}
                        onClick={() => setActiveMenu(item.name)}
                    >
                        <span className="sidebar-icon">
                            {item.icon}
                        </span>

                        <span className="sidebar-text">
                            {item.name}
                        </span>

                    </button>

                ))}

            </div>

            {/* BOTTOM */}
            <div className="sidebar-bottom">

                <div className="sidebar-user">

                    <div className="user-avatar">
                        {user?.name?.charAt(0).toUpperCase()}
                    </div>

                    <div className="sidebar-user-info sidebar-text">

                        <strong>{user?.name}</strong>

                        <span>{user?.email}</span>

                    </div>

                </div>

                {/* LOGOUT */}
                <button
                    className="logout-button"
                    onClick={onLogout}
                    title="Logout"
                >
                    <span className="logout-icon">↪</span>

                    <span className="sidebar-text">
                        Logout
                    </span>

                </button>

            </div>

        </aside>
    );
};

export default Sidebar;
