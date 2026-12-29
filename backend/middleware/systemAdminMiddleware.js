import { isSystemAdminEmail } from "../utils/systemAdmin.js";

export const requireSystemAdmin = (req, res, next) => {
    if (!isSystemAdminEmail(req.user.email)) {
        return res.status(403).json({
            success: false,
            message: "System administrator access is required."
        });
    }

    req.user.isSystemAdmin = true;
    next();
};
