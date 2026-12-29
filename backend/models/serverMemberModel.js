
import mongoose from "mongoose";

const serverMemberSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        server: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Server",
            required: true
        },

        // Existing built-in role
        role: {
            type: String,
            enum: ["owner", "admin", "member"],
            default: "member"
        },

        // New custom roles
        roles: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "Role"
            }
        ],

        joinedAt: {
            type: Date,
            default: Date.now
        }
    },
    {
        timestamps: true
    }
);

serverMemberSchema.index(
    { user: 1, server: 1 },
    { unique: true }
);

const ServerMember = mongoose.model(
    "ServerMember",
    serverMemberSchema
);

export default ServerMember;
