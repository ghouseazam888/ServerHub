
import {
    registerUser,
    loginUser,
    getUserById,
    updateUserLastSeen
} from "../services/authService.js";

import {
    generateAccessToken,
    generateRefreshToken,
    verifyRefreshToken
} from "../utils/tokenUtils.js";

import {
    setAuthCookies,
    clearAuthCookies
} from "../utils/cookieUtils.js";
import { getPlatformSettings } from "../services/platformSettingsService.js";
import { isSystemAdminEmail } from "../utils/systemAdmin.js";

const serializeUser = (user) => ({
    ...user.toObject(),
    isSystemAdmin: isSystemAdminEmail(user.email)
});

// REGISTER
export const register = async (req, res) => {
    try {
        const settings = await getPlatformSettings();
        if (!settings.registrationEnabled) {
            return res.status(403).json({
                success: false,
                message: "New registrations are currently disabled."
            });
        }

        const user = await registerUser(req.body);

        const accessToken = generateAccessToken(user);
        const refreshToken = generateRefreshToken(user);

        setAuthCookies(res, accessToken, refreshToken);

        return res.status(201).json({
            success: true,
            message: "User registered successfully",
            user: serializeUser(user)
        });

    } catch (error) {
        const statusCode = error.code === 11000 ? 409 : 400;

        return res.status(statusCode).json({
            success: false,
            message: error.code === 11000
                ? "Username or email already exists"
                : error.message
        });
    }
};

// LOGIN

// LOGIN
export const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        const user = await loginUser(email, password);

        const accessToken = generateAccessToken(user);
        const refreshToken = generateRefreshToken(user);

        setAuthCookies(res, accessToken, refreshToken);

        return res.status(200).json({
            success: true,
            message: "Login successful",
            user: serializeUser(user)
        });

    } catch (error) {
        return res.status(401).json({
            success: false,
            message: error.message
        });
    }
};


// GET LOGGED-IN USER
export const getMe = async (req, res) => {
    try {
        const user = await getUserById(req.user.userId);

        if (!user || !user.isActive) {
            clearAuthCookies(res);

            return res.status(401).json({
                success: false,
                message: "User not found or inactive"
            });
        }

        return res.status(200).json({
            success: true,
            user: serializeUser(user)
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Return the short-lived access token for Socket.IO authentication.
export const getSocketAccessToken = async (req, res) => {
    const accessToken = req.cookies?.accessToken;

    if (!accessToken) {
        return res.status(401).json({
            success: false,
            message: "Not authorized. Please login."
        });
    }

    res.set("Cache-Control", "no-store");
    return res.status(200).json({
        success: true,
        accessToken
    });
};

// LOGOUT
export const logout = async (req, res) => {
    try {
        await updateUserLastSeen(req.user.userId);

        clearAuthCookies(res);

        return res.status(200).json({
            success: true,
            message: "Logout successful"
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// REFRESH ACCESS TOKEN
export const refresh = async (req, res) => {
    try {
        // Get refresh token from cookie
        const refreshToken = req.cookies?.refreshToken;

        if (!refreshToken) {
            return res.status(401).json({
                success: false,
                message: "Refresh token not found. Please login again."
            });
        }

        // Verify refresh token
        const decoded = verifyRefreshToken(refreshToken);

        // Check whether user exists and is active
        const user = await getUserById(decoded.userId);

        if (!user || !user.isActive) {
            clearAuthCookies(res);

            return res.status(401).json({
                success: false,
                message: "User not found or inactive. Please login again."
            });
        }

        // Generate a new access token
        const newAccessToken = generateAccessToken(
            user
        );

        // Set the new access token cookie
        setAuthCookies(res, newAccessToken, refreshToken);

        return res.status(200).json({
            success: true,
            message: "Access token refreshed successfully",
            accessToken: newAccessToken
        });

    } catch (error) {
        clearAuthCookies(res);

        return res.status(401).json({
            success: false,
            message: "Invalid or expired refresh token. Please login again."
        });
    }
};
