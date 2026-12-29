
import {
    createRole,
    getServerRoles,
    updateRolePermissions,
    deleteRole,
    assignRole,
    removeRole
} from "../services/roleService.js";
import {
    synchronizeServerSocketAccess,
    synchronizeServerSocketsAccess
} from "../services/socketPermissionService.js";


// Create role
export const createRoleController = async (req, res) => {
    try {
        const role = await createRole(
            req.params.serverId,
            req.user.userId,
            req.body
        );

        return res.status(201).json({
            success: true,
            message: "Role created successfully",
            role
        });

    } catch (error) {
        const status = error.code === 11000
            ? 409
            : error.message.startsWith("MISSING_PERMISSION:") ||
                error.message === "NOT_SERVER_MEMBER"
                ? 403
                : 400;
        return res.status(status).json({
            success: false,
            message: error.code === 11000
                ? "Role name already exists in this server"
                : error.message
        });
    }
};


// Get server roles
export const getServerRolesController = async (req, res) => {
    try {
        const roles = await getServerRoles(
            req.params.serverId,
            req.user.userId
        );

        return res.status(200).json({
            success: true,
            count: roles.length,
            roles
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


// Update role permissions
export const updateRolePermissionsController = async (req, res) => {
    try {
        const role = await updateRolePermissions(
            req.params.id,
            req.user.userId,
            req.body.permissions
        );

        const io = req.app.get("io");
        if (io) {
            await synchronizeServerSocketsAccess(io, role.server);
        }

        return res.status(200).json({
            success: true,
            message: "Role permissions updated successfully",
            role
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


// Delete role
export const deleteRoleController = async (req, res) => {
    try {
        const result = await deleteRole(
            req.params.id,
            req.user.userId
        );

        const io = req.app.get("io");
        if (io) {
            await synchronizeServerSocketsAccess(io, result.serverId);
        }

        return res.status(200).json({
            success: true,
            message: "Role deleted successfully"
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


// Assign role to member
export const assignRoleController = async (req, res) => {
    try {
        const { serverId, userId: targetUserId } = req.params;
        const userId = req.user.userId;
        const { roleId } = req.body;

        const result = await assignRole(
            serverId,
            userId,
            targetUserId,
            roleId
        );

        // Get Socket.IO instance
        const io = req.app.get("io");

        // Notify server members
        if (io) {
            io.to(`server:${serverId}`).emit("role_updated", {
                serverId,
                userId: targetUserId,
                roleId,
                action: "assigned"
            });
            await synchronizeServerSocketAccess(
                io,
                serverId,
                targetUserId
            );
        }

        return res.status(200).json({
            success: true,
            message: result.message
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


// Remove role from member
export const removeRoleController = async (req, res) => {
    try {
        const { serverId, userId: targetUserId, roleId } = req.params;
        const userId = req.user.userId;

        const result = await removeRole(
            serverId,
            userId,
            targetUserId,
            roleId
        );

        // Get Socket.IO instance
        const io = req.app.get("io");

        // Notify server members
        if (io) {
            io.to(`server:${serverId}`).emit("role_updated", {
                serverId,
                userId: targetUserId,
                roleId,
                action: "removed"
            });
            await synchronizeServerSocketAccess(
                io,
                serverId,
                targetUserId
            );
        }

        return res.status(200).json({
            success: true,
            message: result.message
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
