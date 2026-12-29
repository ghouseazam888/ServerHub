
import Role from "../models/Role.js";
import Server from "../models/serverModel.js";
import ServerMember from "../models/serverMemberModel.js";

// Check whether the user can manage roles
const checkRolePermission = async (serverId, userId) => {

    const server = await Server.findById(serverId);

    if (!server) {
        throw new Error("Server not found");
    }

    // Server owner can manage roles
    if (server.owner.toString() === userId.toString()) {
        return server;
    }

    // Check whether the user is an admin
    const member = await ServerMember.findOne({
        server: serverId,
        user: userId
    });

    if (!member || member.role !== "admin") {
        throw new Error("You are not allowed to manage roles");
    }

    return server;
};


// 1. Create a custom role
export const createRole = async (serverId, userId, data) => {

    await checkRolePermission(serverId, userId);

    const role = await Role.create({
        server: serverId,
        name: data.name,
        permissions: data.permissions || {},
        createdBy: userId
    });

    return role;
};


// 2. Get all roles of a server
export const getServerRoles = async (serverId, userId) => {

    const server = await Server.findById(serverId);

    if (!server) {
        throw new Error("Server not found");
    }

    // Only server members can view roles
    const member = await ServerMember.findOne({
        server: serverId,
        user: userId
    });

    const isOwner = server.owner.toString() === userId.toString();

    if (!member && !isOwner) {
        throw new Error("You are not a member of this server");
    }

    const roles = await Role.find({
        server: serverId
    });

    return roles;
};


// 3. Update role permissions
export const updateRolePermissions = async (roleId, userId, permissions) => {

    const role = await Role.findById(roleId);

    if (!role) {
        throw new Error("Role not found");
    }

    await checkRolePermission(role.server, userId);

    role.permissions = permissions;

    await role.save();

    return role;
};


// 4. Delete a custom role
export const deleteRole = async (roleId, userId) => {

    const role = await Role.findById(roleId);

    if (!role) {
        throw new Error("Role not found");
    }

    await checkRolePermission(role.server, userId);

    // Remove this role from all members
    await ServerMember.updateMany(
        { server: role.server },
        { $pull: { roles: role._id } }
    );

    await Role.findByIdAndDelete(roleId);

    return true;
};


// 5. Assign a custom role to a member
export const assignRole = async (serverId, userId, targetUserId, roleId) => {

    await checkRolePermission(serverId, userId);

    // Check whether the role belongs to this server
    const role = await Role.findOne({
        _id: roleId,
        server: serverId
    });

    if (!role) {
        throw new Error("Role not found in this server");
    }

    // Check whether the target user is a member
    const member = await ServerMember.findOne({
        server: serverId,
        user: targetUserId
    });

    if (!member) {
        throw new Error("Target user is not a member of this server");
    }

    // Add role without creating duplicates
    await ServerMember.findByIdAndUpdate(
        member._id,
        {
            $addToSet: {
                roles: roleId
            }
        },
        { new: true }
    );

    return {
        message: "Role assigned successfully"
    };
};


// 6. Remove a custom role from a member
export const removeRole = async (serverId, userId, targetUserId, roleId) => {

    await checkRolePermission(serverId, userId);

    // Check whether the role belongs to this server
    const role = await Role.findOne({
        _id: roleId,
        server: serverId
    });

    if (!role) {
        throw new Error("Role not found in this server");
    }

    // Check whether the target user is a member
    const member = await ServerMember.findOne({
        server: serverId,
        user: targetUserId
    });

    if (!member) {
        throw new Error("Target user is not a member of this server");
    }

    await ServerMember.findByIdAndUpdate(
        member._id,
        {
            $pull: {
                roles: roleId
            }
        },
        { new: true }
    );

    return {
        message: "Role removed successfully"
    };
};

