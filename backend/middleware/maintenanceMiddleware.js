import { getPlatformSettings } from "../services/platformSettingsService.js";

const maintenanceExemptPaths = [
    "/auth/",
    "/system-admin"
];

export const blockDuringMaintenance = async (req, res, next) => {
    if (maintenanceExemptPaths.some((path) => req.path.startsWith(path))) {
        return next();
    }

    const settings = await getPlatformSettings();

    if (settings.maintenanceMode) {
        return res.status(503).json({
            success: false,
            message: "ServerHub is temporarily under maintenance. Please try again later."
        });
    }

    next();
};
