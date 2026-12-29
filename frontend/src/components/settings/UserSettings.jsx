
import { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";

const UserSettings = () => {

    const { user } = useAuth();

    const [theme, setTheme] = useState(
        localStorage.getItem("serverhub-theme") || "light"
    );

    const [settings, setSettings] = useState({
        notifications: true,
        sound: true,
        showOnlineStatus: true
    });

    // Apply theme
    useEffect(() => {
        document.documentElement.setAttribute("data-theme", theme);
        localStorage.setItem("serverhub-theme", theme);
    }, [theme]);

    // Update setting
    const handleToggle = (settingName) => {
        setSettings((previous) => ({
            ...previous,
            [settingName]: !previous[settingName]
        }));
    };

    return (
        <div className="user-settings-page">

            <div className="user-settings-header">
                <h2>User Settings</h2>
                <p>Manage your application preferences.</p>
            </div>

            {/* Appearance Settings */}
            <div className="settings-card">

                <h3>Appearance</h3>
                <p>Customize how ServerHub looks.</p>

                <div className="settings-item">
                    <div>
                        <strong>Theme</strong>
                        <span>Choose your preferred appearance.</span>
                    </div>

                    <select
                        value={theme}
                        onChange={(event) => setTheme(event.target.value)}
                    >
                        <option value="light">Light</option>
                        <option value="dark">Dark</option>
                    </select>
                </div>

            </div>

            {/* Notification Settings */}
            <div className="settings-card">

                <h3>Notifications</h3>
                <p>Manage your notification preferences.</p>

                <div className="settings-item">
                    <div>
                        <strong>Enable Notifications</strong>
                        <span>Receive in-app notification preferences.</span>
                    </div>

                    <input
                        type="checkbox"
                        checked={settings.notifications}
                        onChange={() => handleToggle("notifications")}
                    />
                </div>

                <div className="settings-item">
                    <div>
                        <strong>Notification Sound</strong>
                        <span>Enable notification sound preference.</span>
                    </div>

                    <input
                        type="checkbox"
                        checked={settings.sound}
                        onChange={() => handleToggle("sound")}
                    />
                </div>

            </div>

            {/* Privacy Settings */}
            <div className="settings-card">

                <h3>Privacy</h3>
                <p>Manage your visibility preferences.</p>

                <div className="settings-item">
                    <div>
                        <strong>Show Online Status</strong>
                        <span>Allow others to see your online status preference.</span>
                    </div>

                    <input
                        type="checkbox"
                        checked={settings.showOnlineStatus}
                        onChange={() => handleToggle("showOnlineStatus")}
                    />
                </div>

            </div>

            {/* Account Information */}
            <div className="settings-card">

                <h3>Account Information</h3>
                <p>Your registered account details.</p>

                <div className="settings-account-item">
                    <span>Name</span>
                    <strong>{user?.name || "Not available"}</strong>
                </div>

                <div className="settings-account-item">
                    <span>Username</span>
                    <strong>@{user?.username || "Not available"}</strong>
                </div>

                <div className="settings-account-item">
                    <span>Email</span>
                    <strong>{user?.email || "Not available"}</strong>
                </div>

            </div>

        </div>
    );
};

export default UserSettings;
