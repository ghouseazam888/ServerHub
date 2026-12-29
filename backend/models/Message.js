
import mongoose from "mongoose";

const receiptSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        at: {
            type: Date,
            default: Date.now
        }
    },
    {
        _id: false
    }
);

const messageSchema = new mongoose.Schema(
    {
        channel: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Channel",
            default: null
        },

        conversation: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Conversation",
            default: null
        },

        sender: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        content: {
            type: String,
            required: true,
            trim: true
        },

        edited: {
            type: Boolean,
            default: false
        },

        // Users who received the message
        deliveredTo: {
            type: [receiptSchema],
            default: []
        },

        // Users who read the message
        readBy: {
            type: [receiptSchema],
            default: []
        }
    },
    {
        timestamps: true
    }
);

messageSchema.index({ channel: 1, createdAt: -1, _id: -1 });
messageSchema.index({ conversation: 1, createdAt: -1, _id: -1 });

const Message = mongoose.model("Message", messageSchema);

export default Message;
