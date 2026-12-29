import mongoose from "mongoose";

const platformSettingsSchema = new mongoose.Schema(
    {
        key: {
            type: String,
            default: "global",
            unique: true
        },
        registrationEnabled: {
            type: Boolean,
            default: true
        },
        maintenanceMode: {
            type: Boolean,
            default: false
        },
        updatedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        }
    },
    {
        timestamps: true
    }
);

const PlatformSettings = mongoose.model(
    "PlatformSettings",
    platformSettingsSchema
);

export default PlatformSettings;
