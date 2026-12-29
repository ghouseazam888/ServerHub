import mongoose from "mongoose";

const reportSchema = new mongoose.Schema(
    {
        reporter: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        targetType: {
            type: String,
            enum: ["user", "message", "channel", "server"],
            required: true
        },
        targetModel: {
            type: String,
            enum: ["User", "Message", "Channel", "Server"],
            required: true
        },
        targetId: {
            type: mongoose.Schema.Types.ObjectId,
            refPath: "targetModel",
            required: true
        },
        reason: {
            type: String,
            required: true,
            trim: true,
            maxlength: 1000
        },
        status: {
            type: String,
            enum: ["open", "reviewed", "dismissed"],
            default: "open"
        },
        reviewNote: {
            type: String,
            default: "",
            trim: true,
            maxlength: 1000
        },
        reviewedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },
        reviewedAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

reportSchema.index({ status: 1, createdAt: -1 });

const Report = mongoose.model("Report", reportSchema);

export default Report;
