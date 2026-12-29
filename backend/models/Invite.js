
import mongoose from "mongoose";

const inviteSchema = new mongoose.Schema(
    {
        server: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Server",
            required: true
        },

        code: {
            type: String,
            required: true,
            unique: true
        },

        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        expiresAt: {
            type: Date,
            required: true
        },

        maxUses: {
            type: Number,
            default: 0,
            min: 0
        },

        uses: {
            type: Number,
            default: 0,
            min: 0
        },

        isRevoked: {
            type: Boolean,
            default: false
        }
    },
    {
        timestamps: true
    }
);

const Invite = mongoose.model("Invite", inviteSchema);

export default Invite;
