
import { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import UserProfile from "../profile/UserProfile";
import { updateUserProfile } from "../../services/userService";

const UserSettings = () => {
    const { user, updateUser } = useAuth();
    const [theme, setTheme] = useState(
        () => {
            const storedTheme = localStorage.getItem("serverhub-theme");
            return ["system", "light", "dark"].includes(storedTheme)
                ? storedTheme
                : "system";
        }
    );
    const [settings, setSettings] = useState({
        notifications: true,
        sound: true,
        showOnlineStatus: user?.showOnlineStatus !== false
    });
    const [savingPresence, setSavingPresence] = useState(false);
    const [presenceError, setPresenceError] = useState("");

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

    const handleOnlineStatusToggle = async () => {
        const showOnlineStatus = !settings.showOnlineStatus;
        setSavingPresence(true);
        setPresenceError("");

        try {
            const response = await updateUserProfile({ showOnlineStatus });
            updateUser(response.user);
            setSettings((previous) => ({
                ...previous,
                showOnlineStatus
            }));
        } catch (error) {
            setPresenceError(
                error.response?.data?.message ||
                "Could not update online status visibility."
            );
        } finally {
            setSavingPresence(false);
        }
    };

    return (
        <div className="user-settings-page">

            <div className="user-settings-header">
                <h2>User Settings</h2>
                <p>Manage your profile and application preferences.</p>
            </div>

            <UserProfile />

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
                        <option value="system">System</option>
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
                        <span>Let other users see when you are online.</span>
                    </div>

                    <input
                        type="checkbox"
                        checked={settings.showOnlineStatus}
                        onChange={handleOnlineStatusToggle}
                        disabled={savingPresence}
                    />
                </div>
                {presenceError && (
                    <p className="settings-error" role="alert">
                        {presenceError}
                    </p>
                )}

            </div>

        </div>
    );
};

export default UserSettings;
