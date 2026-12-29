
import {
    createInvite,
    joinServerWithInvite,
    getServerInvites,
    revokeInvite,
    validateInvite
} from "../services/inviteService.js";


// Generate invitation
export const createInviteController = async (req, res) => {
    try {
        const invite = await createInvite(
            req.params.serverId,
            req.user.userId,
            req.body
        );

        return res.status(201).json({
            success: true,
            message: "Invitation created successfully",
            invite
        });

    } catch (error) {
        return res.status(
            error.message.startsWith("MISSING_PERMISSION:") ||
            error.message === "NOT_SERVER_MEMBER" ? 403 : 400
        ).json({
            success: false,
            message: error.message
        });
    }
};


// Join server using invitation
export const joinServerWithInviteController = async (req, res) => {
    try {
        const result = await joinServerWithInvite(
            req.params.code,
            req.user.userId
        );

        return res.status(200).json({
            success: true,
            message: "Joined server successfully",
            ...result
        });

    } catch (error) {
        return res.status(400).json({
            success: false,
            message: error.message
        });
    }
};


// Get server invitations
export const getServerInvitesController = async (req, res) => {
    try {
        const invites = await getServerInvites(
            req.params.serverId,
            req.user.userId
        );

        return res.status(200).json({
            success: true,
            count: invites.length,
            invites
        });

    } catch (error) {
        return res.status(
            error.message.startsWith("MISSING_PERMISSION:") ||
            error.message === "NOT_SERVER_MEMBER" ? 403 : 400
        ).json({
            success: false,
            message: error.message
        });
    }
};


// Revoke invitation
export const revokeInviteController = async (req, res) => {
    try {
        await revokeInvite(
            req.params.id,
            req.user.userId
        );

        return res.status(200).json({
            success: true,
            message: "Invitation revoked successfully"
        });

    } catch (error) {
        return res.status(
            error.message.startsWith("MISSING_PERMISSION:") ||
            error.message === "NOT_SERVER_MEMBER" ? 403 : 400
        ).json({
            success: false,
            message: error.message
        });
    }
};


export const validateInviteController = async (req, res) => {
    try {
        const result = await validateInvite(
            req.params.token
        );

        return res.status(200).json({
            success: true,
            message: "Invitation is valid",
            ...result
        });

    } catch (error) {
        return res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

