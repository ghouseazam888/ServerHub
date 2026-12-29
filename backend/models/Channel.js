
import mongoose from "mongoose";

const channelSchema = new mongoose.Schema(
    {
        server: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Server",
            required: true
        },

        name: {
            type: String,
            required: true,
            trim: true
        },

        description: {
            type: String,
            default: "",
            trim: true
        },

        category: {
            type: String,
            default: "General",
            trim: true
        },

        type: {
            type: String,
            enum: ["text", "voice"],
            default: "text"
        },

        isPrivate: {
            type: Boolean,
            default: false
        },

        allowedRoles: [{
            type: String,
            enum: ["owner", "admin", "member"]
        }],

        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        }
    },
    {
        timestamps: true
    }
);

const Channel = mongoose.model("Channel", channelSchema);

export default Channel;
