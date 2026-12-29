
import { verifyAccessToken } from "../utils/tokenUtils.js";
import { clearAuthCookies } from "../utils/cookieUtils.js";
import User from "../models/userModel.js";

export const protect = async (req, res, next) => {
    let decoded;
    try {
        const token = req.cookies?.accessToken;

        if (!token) {
            return res.status(401).json({
                success: false,
                message: "Not authorized. Please login."
            });
        }

        decoded = verifyAccessToken(token);
    } catch (error) {
        return res.status(401).json({
            success: false,
            message: "Invalid or expired access token"
        });
    }

    const user = await User.findById(decoded.userId).select("email isActive");

    if (!user || !user.isActive) {
        clearAuthCookies(res);
        return res.status(401).json({
            success: false,
            message: "Your account is inactive or no longer available."
        });
    }

    req.user = decoded;
    req.user.email = user.email;
    next();
};
