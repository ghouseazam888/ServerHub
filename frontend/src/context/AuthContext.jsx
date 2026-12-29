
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
import {
    setSocketAccessToken,
    setSocketAccessTokenRefreshHandler
} from "../socket/socket";

const AuthContext = createContext();

const initializeSocketAuth = async () => {
    try {
        const response = await getSocketAccessToken();
        setSocketAccessToken(response.accessToken);
    } catch (error) {
        console.error("Failed to initialize authenticated socket:", error);
    }
};

export const AuthProvider = ({ children }) => {

    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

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
