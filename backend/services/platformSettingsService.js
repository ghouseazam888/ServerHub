import PlatformSettings from "../models/PlatformSettings.js";

export const getPlatformSettings = () =>
    PlatformSettings.findOneAndUpdate(
        { key: "global" },
        { $setOnInsert: { key: "global" } },
        {
            new: true,
            upsert: true,
            setDefaultsOnInsert: true
        }
    );
