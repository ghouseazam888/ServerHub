
import { useState } from "react";
import { useAuth } from "../../context/AuthContext";
import UserProfile from "../profile/UserProfile";
import { updateUserProfile } from "../../services/userService";

const UserSettings = () => {
    const { user, updateUser } = useAuth();
    const [settings, setSettings] = useState({
        notifications: true,
        sound: true,
        showOnlineStatus: user?.showOnlineStatus !== false
    });
    const [savingPresence, setSavingPresence] = useState(false);
    const [presenceError, setPresenceError] = useState("");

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
                <p>Manage your profile, notifications, and privacy preferences.</p>
            </div>

            <UserProfile />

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
