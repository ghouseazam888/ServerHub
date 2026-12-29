
import User from "../models/userModel.js";
import {
    synchronizeServerSocketAccess
} from "../services/socketPermissionService.js";

import {
    createServer as createServerService,
    joinServer as joinServerService,
    getUserServers as getUserServersService,
    getServerById as getServerByIdService,
    updateServer as updateServerService,
    leaveServer as leaveServerService,
    getServerMembers as getServerMembersService,
    removeServerMember as removeServerMemberService,
    setServerMemberRole as setServerMemberRoleService,
    deleteServer as deleteServerService
} from "../services/serverService.js";

// POST /api/servers
export const createServer = async (req, res) => {
    try {
        const { name, description, icon } = req.body;

        if (!name || typeof name !== "string" || !name.trim()) {
            return res.status(400).json({
                success: false,
                message: "Server name is required"
            });
        }

        const userId = req.user.userId;

        const server = await createServerService(
            {
                name: name.trim(),
                description,
                icon
            },
            userId
        );

        return res.status(201).json({
            success: true,
            message: "Server created successfully",
            server
        });

    } catch (error) {
        console.log("Create server error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to create server"
        });
    }
};

// POST /api/servers/:serverId/join
export const joinServer = async (req, res) => {
    try {
        const { serverId } = req.params;
        const userId = req.user.userId;

        const result = await joinServerService(serverId, userId);

        // Get the joining user's details
        const user = await User.findById(userId).select("name username profileImage");

        // Get Socket.IO instance
        const io = req.app.get("io");

        // Notify existing server members
        if (io) {
            io.to(`server:${serverId}`).emit("member_joined", {
                userId,
                serverId,
                name: user?.name,
                username: user?.username,
                profileImage: user?.profileImage || ""
            });
        }

        return res.status(200).json({
            success: true,
            message: "Joined server successfully",
            server: {
                _id: result.server._id,
                name: result.server.name,
                description: result.server.description
            },
            membership: result.membership
        });

    } catch (error) {
        if (error.message === "SERVER_NOT_FOUND") {
            return res.status(404).json({
                success: false,
                message: "Server not found"
            });
        }

        if (error.message === "ALREADY_MEMBER") {
            return res.status(409).json({
                success: false,
                message: "You are already a member of this server"
            });
        }

        console.log("Join server error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to join server"
        });
    }
};

// GET /api/servers
export const getUserServers = async (req, res) => {
    try {
        const userId = req.user.userId;
        const servers = await getUserServersService(userId);

        return res.status(200).json({
            success: true,
            count: servers.length,
            servers
        });
    } catch (error) {
        console.log("Get user servers error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve servers"
        });
    }
};

// GET /api/servers/:serverId
export const getServerById = async (req, res) => {
    try {
        const { serverId } = req.params;
        const userId = req.user.userId;

        const result = await getServerByIdService(serverId, userId);

        return res.status(200).json({
            success: true,
            role: result.membership.role,
            permissions: result.permissions,
            server: result.server
        });

    } catch (error) {
        if (error.message === "SERVER_NOT_FOUND") {
            return res.status(404).json({
                success: false,
                message: "Server not found"
            });
        }

        if (error.message === "NOT_SERVER_MEMBER") {
            return res.status(403).json({
                success: false,
                message: "You are not a member of this server"
            });
        }

        if (error.message.startsWith("MISSING_PERMISSION:")) {
            return res.status(403).json({
                success: false,
                message: "You do not have permission to view this server"
            });
        }

        console.log("Get server details error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve server details"
        });
    }
};

// PUT /api/servers/:serverId
export const updateServer = async (req, res) => {
    try {
        const { serverId } = req.params;
        const userId = req.user.userId;
        const { name, description, icon } = req.body;

        if (
            name !== undefined &&
            (typeof name !== "string" || !name.trim())
        ) {
            return res.status(400).json({
                success: false,
                message: "Server name cannot be empty"
            });
        }

        const updatedServer = await updateServerService(
            serverId,
            userId,
            { name, description, icon }
        );

        return res.status(200).json({
            success: true,
            message: "Server updated successfully",
            server: updatedServer
        });

    } catch (error) {
        if (error.message === "SERVER_NOT_FOUND") {
            return res.status(404).json({
                success: false,
                message: "Server not found"
            });
        }

        if (error.message === "NOT_AUTHORIZED" ||
            error.message.startsWith("MISSING_PERMISSION:")) {
            return res.status(403).json({
                success: false,
                message: "You do not have permission to update this server"
            });
        }

        if (error.message === "INVALID_SERVER_NAME") {
            return res.status(400).json({
                success: false,
                message: "Server name cannot be empty"
            });
        }

        console.log("Update server error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update server"
        });
    }
};

// POST /api/servers/:serverId/leave
export const leaveServer = async (req, res) => {
    try {
        const { serverId } = req.params;
        const userId = req.user.userId;

        await leaveServerService(serverId, userId);

        return res.status(200).json({
            success: true,
            message: "You have left the server successfully"
        });

    } catch (error) {
        if (error.message === "SERVER_NOT_FOUND") {
            return res.status(404).json({
                success: false,
                message: "Server not found"
            });
        }

        if (error.message === "NOT_SERVER_MEMBER") {
            return res.status(404).json({
                success: false,
                message: "You are not a member of this server"
            });
        }

        if (error.message === "OWNER_CANNOT_LEAVE") {
            return res.status(403).json({
                success: false,
                message: "Server owner cannot leave the server"
            });
        }

        console.log("Leave server error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to leave server"
        });
    }
};

// GET /api/servers/:serverId/members
export const getServerMembers = async (req, res) => {
    try {
        const { serverId } = req.params;
        const userId = req.user.userId;

        const members = await getServerMembersService(serverId, userId);

        return res.status(200).json({
            success: true,
            count: members.length,
            members
        });

    } catch (error) {
        if (error.message === "SERVER_NOT_FOUND") {
            return res.status(404).json({
                success: false,
                message: "Server not found"
            });
        }

        if (error.message === "NOT_SERVER_MEMBER") {
            return res.status(403).json({
                success: false,
                message: "You are not a member of this server"
            });
        }

        if (error.message.startsWith("MISSING_PERMISSION:")) {
            return res.status(403).json({
                success: false,
                message: "You do not have permission to view server members"
            });
        }

        console.log("Get server members error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve server members"
        });
    }
};


// DELETE /api/servers/:serverId/members/:userId
export const removeServerMember = async (req, res) => {
    try {
        const { serverId, userId: targetUserId } = req.params;
        const userId = req.user.userId;

        // Remove member from MongoDB
        await removeServerMemberService(
            serverId,
            userId,
            targetUserId
        );

        // Get Socket.IO instance
        const io = req.app.get("io");

        if (io) {
            const roomName = `server:${serverId}`;

            io.to(roomName).emit("member_removed", {
                userId: targetUserId,
                serverId
            });
            await synchronizeServerSocketAccess(
                io,
                serverId,
                targetUserId,
                true
            );
        }

        return res.status(200).json({
            success: true,
            message: "Member removed from server successfully"
        });

    } catch (error) {
        if (error.message === "SERVER_NOT_FOUND") {
            return res.status(404).json({
                success: false,
                message: "Server not found"
            });
        }

        if (error.message === "NOT_SERVER_MEMBER") {
            return res.status(403).json({
                success: false,
                message: "You are not a member of this server"
            });
        }

        if (error.message === "NOT_AUTHORIZED" ||
            error.message.startsWith("MISSING_PERMISSION:")) {
            return res.status(403).json({
                success: false,
                message: "You do not have permission to manage this member"
            });
        }

        if (error.message === "CANNOT_REMOVE_SELF") {
            return res.status(400).json({
                success: false,
                message: "You cannot remove yourself using this API"
            });
        }

        if (error.message === "TARGET_NOT_MEMBER") {
            return res.status(404).json({
                success: false,
                message: "Target user is not a member of this server"
            });
        }

        if (error.message === "CANNOT_REMOVE_OWNER") {
            return res.status(403).json({
                success: false,
                message: "Server owner cannot be removed"
            });
        }

        console.log("Remove server member error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to remove server member"
        });
    }
};

// PATCH /api/servers/:serverId/members/:userId/role
export const setServerMemberRole = async (req, res) => {
    try {
        const { serverId, userId: targetUserId } = req.params;
        const membership = await setServerMemberRoleService(
            serverId,
            req.user.userId,
            targetUserId,
            req.body.role,
            req.user.email
        );

        const io = req.app.get("io");
        if (io) {
            io.to(`server:${serverId}`).emit("member_role_updated", {
                serverId,
                userId: targetUserId,
                role: membership.role
            });
            await synchronizeServerSocketAccess(
                io,
                serverId,
                targetUserId
            );
        }

        return res.status(200).json({
            success: true,
            message: "Member role updated successfully",
            role: membership.role
        });
    } catch (error) {
        if (error.message === "SERVER_NOT_FOUND") {
            return res.status(404).json({
                success: false,
                message: "Server not found"
            });
        }

        if (error.message === "TARGET_NOT_MEMBER") {
            return res.status(404).json({
                success: false,
                message: "Target user is not a member of this server"
            });
        }

        if (
            error.message === "NOT_AUTHORIZED" ||
            error.message === "CANNOT_CHANGE_OWNER_ROLE"
        ) {
            return res.status(403).json({
                success: false,
                message: "Only the server owner or a system administrator can change administrator privileges"
            });
        }

        return res.status(400).json({
            success: false,
            message: error.message === "INVALID_MEMBER_ROLE"
                ? "Role must be admin or member"
                : "Failed to update member role"
        });
    }
};


// DELETE /api/servers/:serverId
export const deleteServer = async (req, res) => {
    try {
        const { serverId } = req.params;
        const userId = req.user.userId;

        await deleteServerService(serverId, userId);

        return res.status(200).json({
            success: true,
            message: "Server deleted successfully"
        });

    } catch (error) {
        if (error.message === "SERVER_NOT_FOUND") {
            return res.status(404).json({
                success: false,
                message: "Server not found"
            });
        }

        if (error.message === "NOT_AUTHORIZED") {
            return res.status(403).json({
                success: false,
                message: "Only the server owner can delete this server"
            });
        }

        return res.status(500).json({
            success: false,
            message: "Failed to delete server",
            error: error.message
        });
    }
};
