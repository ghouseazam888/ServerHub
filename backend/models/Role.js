
import mongoose from "mongoose";

const roleSchema = new mongoose.Schema(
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

        permissions: {
            viewServer: {
                type: Boolean,
                default: true
            },
            viewChannels: {
                type: Boolean,
                default: true
            },
            viewMembers: {
                type: Boolean,
                default: true
            },
            sendMessages: {
                type: Boolean,
                default: true
            },
            manageMessages: {
                type: Boolean,
                default: false
            },
            manageChannels: {
                type: Boolean,
                default: false
            },
            createChannels: {
                type: Boolean,
                default: false
            },
            deleteChannels: {
                type: Boolean,
                default: false
            },
            manageMembers: {
                type: Boolean,
                default: false
            },
            createInvites: {
                type: Boolean,
                default: false
            },
            manageRoles: {
                type: Boolean,
                default: false
            },
            manageServer: {
                type: Boolean,
                default: false
            }
        },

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

// Same server cannot have two roles with the same name
roleSchema.index(
    { server: 1, name: 1 },
    { unique: true }
);

const Role = mongoose.model("Role", roleSchema);

export default Role;
