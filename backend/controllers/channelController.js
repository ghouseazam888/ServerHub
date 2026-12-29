
import {
    createChannel,
    getAllChannels,
    getChannelById,
    updateChannel,
    deleteChannel
} from "../services/channelService.js";


// CREATE CHANNEL
export const createChannelController = async (req, res) => {
    try {
        const channel = await createChannel(
            req.params.serverId,
            req.user.userId,
            req.body
        );

        res.status(201).json({
            success: true,
            message: "Channel created successfully",
            channel
        });

    } catch (error) {
        res.status(
            error.message.startsWith("MISSING_PERMISSION:") ||
            error.message === "NOT_SERVER_MEMBER" ||
            error.message === "PRIVATE_CHANNEL_ACCESS_DENIED" ? 403 : 400
        ).json({
            success: false,
            message: error.message
        });
    }
};


// GET ALL CHANNELS
export const getAllChannelsController = async (req, res) => {
    try {
        const channels = await getAllChannels(
            req.params.serverId,
            req.user.userId
        );

        res.status(200).json({
            success: true,
            count: channels.length,
            channels
        });

    } catch (error) {
        res.status(
            error.message.startsWith("MISSING_PERMISSION:") ||
            error.message === "NOT_SERVER_MEMBER" ||
            error.message === "PRIVATE_CHANNEL_ACCESS_DENIED" ? 403 : 400
        ).json({
            success: false,
            message: error.message
        });
    }
};


// GET CHANNEL BY ID
export const getChannelByIdController = async (req, res) => {
    try {
        const channel = await getChannelById(
            req.params.id,
            req.user.userId
        );

        res.status(200).json({
            success: true,
            channel
        });

    } catch (error) {
        res.status(
            error.message.startsWith("MISSING_PERMISSION:") ||
            error.message === "NOT_SERVER_MEMBER" ||
            error.message === "PRIVATE_CHANNEL_ACCESS_DENIED" ? 403 : 400
        ).json({
            success: false,
            message: error.message
        });
    }
};


// UPDATE CHANNEL
export const updateChannelController = async (req, res) => {
    try {
        const channel = await updateChannel(
            req.params.id,
            req.user.userId,
            req.body
        );

        res.status(200).json({
            success: true,
            message: "Channel updated successfully",
            channel
        });

    } catch (error) {
        res.status(
            error.message.startsWith("MISSING_PERMISSION:") ||
            error.message === "NOT_SERVER_MEMBER" ||
            error.message === "PRIVATE_CHANNEL_ACCESS_DENIED" ? 403 : 400
        ).json({
            success: false,
            message: error.message
        });
    }
};


// DELETE CHANNEL
export const deleteChannelController = async (req, res) => {
    try {
        await deleteChannel(
            req.params.id,
            req.user.userId
        );

        res.status(200).json({
            success: true,
            message: "Channel deleted successfully"
        });

    } catch (error) {
        res.status(
            error.message.startsWith("MISSING_PERMISSION:") ||
            error.message === "NOT_SERVER_MEMBER" ||
            error.message === "PRIVATE_CHANNEL_ACCESS_DENIED" ? 403 : 400
        ).json({
            success: false,
            message: error.message
        });
    }
};
