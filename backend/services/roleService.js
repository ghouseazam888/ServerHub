import Role from "../models/Role.js";
import ServerMember from "../models/serverMemberModel.js";
import {
    getServerPermissionContext,
    permissionDefaults,
    requireServerPermission
} from "./serverPermissionService.js";

const requireRoleManager = (serverId, userId) =>
    requireServerPermission(serverId, userId, "manageRoles");

const validateGrantedPermissions = (permissions, context) => {
    if (!permissions || typeof permissions !== "object" || Array.isArray(permissions)) {
        throw new Error("Role permissions must be an object");
    }

    for (const [permission, allowed] of Object.entries(permissions)) {
        if (!Object.prototype.hasOwnProperty.call(permissionDefaults, permission)) {
            throw new Error(`Unknown role permission: ${permission}`);
        }
        if (typeof allowed !== "boolean") {
            throw new Error(`${permission} must be a boolean`);
        }
    }

    const normalizedPermissions = Object.fromEntries(
        Object.keys(permissionDefaults).map((permission) => [
            permission,
            permissions[permission] ?? permissionDefaults[permission]
        ])
    );

    if (!context.isOwner) {
        for (const [permission, allowed] of Object.entries(normalizedPermissions)) {
            if (allowed && !context.permissions[permission]) {
                throw new Error(`You cannot grant the ${permission} permission`);
            }
        }
    }

    return normalizedPermissions;
};

// Create a custom role
export const createRole = async (serverId, userId, data) => {
    const context = await requireRoleManager(serverId, userId);
    const permissions = validateGrantedPermissions(
        data.permissions || {},
        context
    );

    if (typeof data.name !== "string" || !data.name.trim()) {
        throw new Error("Role name is required");
    }

    return Role.create({
        server: serverId,
        name: data.name.trim(),
        permissions,
        createdBy: userId
    });
};

// Get all roles of a server
export const getServerRoles = async (serverId, userId) => {
    const context = await getServerPermissionContext(serverId, userId);

    if (
        !context.permissions.viewServer &&
        !context.permissions.manageRoles &&
        !context.permissions.createChannels
    ) {
        throw new Error("MISSING_PERMISSION:viewServer");
    }

    return Role.find({ server: serverId });
};

// Update role permissions
export const updateRolePermissions = async (roleId, userId, permissions) => {
    const role = await Role.findById(roleId);

    if (!role) {
        throw new Error("Role not found");
    }

    const context = await requireRoleManager(role.server, userId);
    role.permissions = validateGrantedPermissions(permissions, context);

    await role.save();

    return role;
};

// Delete a custom role
export const deleteRole = async (roleId, userId) => {
    const role = await Role.findById(roleId);

    if (!role) {
        throw new Error("Role not found");
    }

    await requireRoleManager(role.server, userId);
    await ServerMember.updateMany(
        { server: role.server },
        { $pull: { roles: role._id } }
    );
    await Role.findByIdAndDelete(roleId);

    return { serverId: role.server };
};

// Assign a custom role to a member
export const assignRole = async (serverId, userId, targetUserId, roleId) => {
    const context = await requireRoleManager(serverId, userId);
    const role = await Role.findOne({
        _id: roleId,
        server: serverId
    });

    if (!role) {
        throw new Error("Role not found in this server");
    }

    validateGrantedPermissions(
        Object.fromEntries(
            Object.keys(permissionDefaults).map((permission) => [
                permission,
                role.permissions?.[permission] ?? permissionDefaults[permission]
            ])
        ),
        context
    );

    const member = await ServerMember.findOne({
        server: serverId,
        user: targetUserId
    });

    if (!member) {
        throw new Error("Target user is not a member of this server");
    }

    if (String(context.server.owner) === String(targetUserId)) {
        throw new Error("The server owner's role cannot be changed");
    }

    await ServerMember.findByIdAndUpdate(
        member._id,
        { $addToSet: { roles: roleId } },
        { new: true }
    );

    return { message: "Role assigned successfully" };
};

// Remove a custom role from a member
export const removeRole = async (serverId, userId, targetUserId, roleId) => {
    const context = await requireRoleManager(serverId, userId);
    const role = await Role.findOne({
        _id: roleId,
        server: serverId
    });

    if (!role) {
        throw new Error("Role not found in this server");
    }

    const member = await ServerMember.findOne({
        server: serverId,
        user: targetUserId
    });

    if (!member) {
        throw new Error("Target user is not a member of this server");
    }

    if (String(context.server.owner) === String(targetUserId)) {
        throw new Error("The server owner's role cannot be changed");
    }

    await ServerMember.findByIdAndUpdate(
        member._id,
        { $pull: { roles: roleId } },
        { new: true }
    );

    return { message: "Role removed successfully" };
};
