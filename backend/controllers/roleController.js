
import {
    createRole,
    getServerRoles,
    updateRolePermissions,
    deleteRole,
    assignRole,
    removeRole
} from "../services/roleService.js";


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
        return res.status(error.code === 11000 ? 409 : 400).json({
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
        return res.status(400).json({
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

        return res.status(200).json({
            success: true,
            message: "Role permissions updated successfully",
            role
        });

    } catch (error) {
        return res.status(400).json({
            success: false,
            message: error.message
        });
    }
};


// Delete role
export const deleteRoleController = async (req, res) => {
    try {
        await deleteRole(
            req.params.id,
            req.user.userId
        );

        return res.status(200).json({
            success: true,
            message: "Role deleted successfully"
        });

    } catch (error) {
        return res.status(400).json({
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
        }

        return res.status(200).json({
            success: true,
            message: result.message
        });

    } catch (error) {
        return res.status(400).json({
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
        }

        return res.status(200).json({
            success: true,
            message: result.message
        });

    } catch (error) {
        return res.status(400).json({
            success: false,
            message: error.message
        });
    }
};
