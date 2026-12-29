import { useAuth } from "../../context/AuthContext";

const UserPresence = ({ userId }) => {
    const { onlineUserIds } = useAuth();
    const isOnline = onlineUserIds.has(String(userId));

    return (
        <span
            className={`user-presence ${isOnline ? "is-online" : "is-offline"}`}
            aria-label={isOnline ? "Online" : "Offline"}
        >
            <span className="user-presence-indicator" aria-hidden="true" />
            {isOnline ? "Online" : "Offline"}
        </span>
    );
};

export default UserPresence;
