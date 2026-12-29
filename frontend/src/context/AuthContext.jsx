
import {
    createContext,
    useContext,
    useEffect,
    useState
} from "react";

import {
    registerUser,
    loginUser,
    getCurrentUser,
    getSocketAccessToken,
    logoutUser
} from "../services/authService";
import socket, {
    connectSocket,
    setSocketAccessToken,
    setSocketAccessTokenRefreshHandler
} from "../socket/socket";

const AuthContext = createContext();

const initializeSocketAuth = async () => {
    try {
        const response = await getSocketAccessToken();
        setSocketAccessToken(response.accessToken);
        connectSocket();
    } catch (error) {
        console.error("Failed to initialize authenticated socket:", error);
    }
};

export const AuthProvider = ({ children }) => {

    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [onlineUserIds, setOnlineUserIds] = useState(() => new Set());

    useEffect(() => {
        const handlePresenceSnapshot = ({ userIds = [] } = {}) => {
            setOnlineUserIds(new Set(userIds.map((userId) => String(userId))));
        };
        const handleUserOnline = ({ userId } = {}) => {
            if (!userId) return;
            setOnlineUserIds((previous) => new Set(previous).add(String(userId)));
        };
        const handleUserOffline = ({ userId } = {}) => {
            if (!userId) return;
            setOnlineUserIds((previous) => {
                const next = new Set(previous);
                next.delete(String(userId));
                return next;
            });
        };

        socket.on("presence_snapshot", handlePresenceSnapshot);
        socket.on("user_online", handleUserOnline);
        socket.on("user_offline", handleUserOffline);

        return () => {
            socket.off("presence_snapshot", handlePresenceSnapshot);
            socket.off("user_online", handleUserOnline);
            socket.off("user_offline", handleUserOffline);
        };
    }, []);

    useEffect(() => {
        let refreshing = false;
        const refreshSocketToken = async () => {
            if (refreshing) return;
            refreshing = true;
            try {
                await initializeSocketAuth();
            } finally {
                refreshing = false;
            }
        };

        setSocketAccessTokenRefreshHandler(refreshSocketToken);
        return () => setSocketAccessTokenRefreshHandler(null);
    }, []);

    // Check whether user is already logged in
    useEffect(() => {
        const checkAuth = async () => {
            try {
                const response = await getCurrentUser();
                setUser(response.user);
                await initializeSocketAuth();
            } catch {
                setUser(null);
            } finally {
                setLoading(false);
            }
        };

        checkAuth();
    }, []);

    // Register
    const register = async (userData) => {
        const response = await registerUser(userData);

        setUser(response.user);
        await initializeSocketAuth();

        return response;
    };

    // Login
    const login = async (credentials) => {
        const response = await loginUser(credentials);

        setUser(response.user);
        await initializeSocketAuth();

        return response;
    };

    // Logout
    const logout = async () => {
        try {
            await logoutUser();
        } finally {
            setSocketAccessToken(null);
            setUser(null);
        }
    };

  const updateUser = (updatedUser) => {
    setUser((previousUser) => ({
        ...previousUser,
        ...updatedUser
    }));
};

const value = {
    user,
    onlineUserIds,
    loading,
    isAuthenticated: !!user,
    register,
    login,
    logout,
    updateUser
};

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};

// Custom hook to access authentication
export const useAuth = () => {
    return useContext(AuthContext);
};
