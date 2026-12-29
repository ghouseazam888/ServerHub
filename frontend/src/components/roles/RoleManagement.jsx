
import { useEffect, useState } from "react";

import {
    createRole,
    getServerRoles,
    updateRole,
    deleteRole
} from "../../services/roleService";

const permissionLabels = {
    viewServer: "View Server",
    viewChannels: "View Channels",
    viewMembers: "View Members",
    sendMessages: "Send Messages",
    manageMessages: "Manage Messages",
    manageChannels: "Manage Channels",
    createChannels: "Create Channels",
    deleteChannels: "Delete Channels",
    manageMembers: "Manage Members",
    createInvites: "Create Invites",
    manageRoles: "Manage Roles",
    manageServer: "Manage Server"
};

const defaultPermissions = {
    viewServer: true,
    viewChannels: true,
    viewMembers: true,
    sendMessages: true,
    manageMessages: false,
    manageChannels: false,
    createChannels: false,
    deleteChannels: false,
    manageMembers: false,
    createInvites: false,
    manageRoles: false,
    manageServer: false
};

// Ensure every permission has a boolean value
const normalizePermissions = (permissions = {}) => {
    return Object.keys(defaultPermissions).reduce(
        (result, permission) => {
            result[permission] = Boolean(permissions[permission]);
            return result;
        },
        {}
    );
};

const RoleManagement = ({ serverId }) => {
    const [roles, setRoles] = useState([]);
    const [roleName, setRoleName] = useState("");
    const [permissions, setPermissions] = useState({
        ...defaultPermissions
    });

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [savingRoleId, setSavingRoleId] = useState("");
    const [deletingRoleId, setDeletingRoleId] = useState("");

    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    // GET SERVER ROLES
    const fetchRoles = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await getServerRoles(serverId);

            const formattedRoles = (response.roles || []).map((role) => ({
                ...role,
                permissions: normalizePermissions(role.permissions)
            }));

            setRoles(formattedRoles);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to load roles."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (serverId) {
            fetchRoles();
        } else {
            setLoading(false);
            setError("Server ID is missing.");
        }
    }, [serverId]);

    // CREATE FORM PERMISSION CHANGE
    const handlePermissionChange = (permission) => {
        setPermissions((previous) => ({
            ...previous,
            [permission]: !previous[permission]
        }));
    };

    // CREATE NEW ROLE
    const handleCreateRole = async (event) => {
        event.preventDefault();

        if (!roleName.trim()) {
            setError("Please enter a role name.");
            return;
        }

        try {
            setSaving(true);
            setError("");
            setMessage("");

            await createRole(serverId, {
                name: roleName.trim(),
                permissions
            });

            setRoleName("");
            setPermissions({ ...defaultPermissions });

            setMessage("Role created successfully.");

            await fetchRoles();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to create role."
            );
        } finally {
            setSaving(false);
        }
    };

    // CHANGE EXISTING ROLE PERMISSION
    const handleRolePermissionChange = (roleId, permission) => {
        setRoles((previous) =>
            previous.map((role) =>
                role._id === roleId
                    ? {
                        ...role,
                        permissions: {
                            ...role.permissions,
                            [permission]: !role.permissions[permission]
                        }
                    }
                    : role
            )
        );
    };

    // SAVE EXISTING ROLE PERMISSIONS
    const handlePermissionUpdate = async (role) => {
        try {
            setSavingRoleId(role._id);
            setError("");
            setMessage("");

            await updateRole(role._id, {
                permissions: normalizePermissions(role.permissions)
            });

            setMessage(
                `${role.name} permissions updated successfully.`
            );

            await fetchRoles();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to update permissions."
            );
        } finally {
            setSavingRoleId("");
        }
    };

    // DELETE ROLE
    const handleDeleteRole = async (role) => {
        const confirmed = window.confirm(
            `Are you sure you want to delete the "${role.name}" role?`
        );

        if (!confirmed) return;

        try {
            setDeletingRoleId(role._id);
            setError("");
            setMessage("");

            await deleteRole(role._id);

            setRoles((previous) =>
                previous.filter((item) => item._id !== role._id)
            );

            setMessage("Role deleted successfully.");
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to delete role."
            );
        } finally {
            setDeletingRoleId("");
        }
    };

    if (loading) {
        return <p>Loading roles...</p>;
    }

    return (
        <div className="role-management">

            <div className="role-management-header">
                <h2>Role Management</h2>
                <p>Create and manage server roles and permissions.</p>
            </div>

            {error && (
                <p className="dashboard-error">{error}</p>
            )}

            {message && (
                <p className="role-success">{message}</p>
            )}

            {/* CREATE ROLE */}
            <form
                className="create-role-form"
                onSubmit={handleCreateRole}
            >
                <h3>Create New Role</h3>

                <input
                    type="text"
                    placeholder="Enter role name"
                    value={roleName}
                    onChange={(event) =>
                        setRoleName(event.target.value)
                    }
                />

                <h4>Role Permissions</h4>

                <div className="role-permission-grid">
                    {Object.entries(permissionLabels).map(
                        ([permission, label]) => (
                            <label key={permission}>
                                <input
                                    type="checkbox"
                                    checked={permissions[permission]}
                                    onChange={() =>
                                        handlePermissionChange(permission)
                                    }
                                />

                                {label}
                            </label>
                        )
                    )}
                </div>

                <button type="submit" disabled={saving}>
                    {saving ? "Creating..." : "Create Role"}
                </button>
            </form>

            {/* EXISTING ROLES */}
            <div className="existing-roles">
                <h3>Existing Roles</h3>

                {roles.length === 0 ? (
                    <p>No custom roles created yet.</p>
                ) : (
                    roles.map((role) => (
                        <div className="role-card" key={role._id}>

                            <div className="role-card-header">
                                <h4>{role.name}</h4>

                                <button
                                    type="button"
                                    className="delete-channel-button"
                                    disabled={
                                        deletingRoleId === role._id
                                    }
                                    onClick={() =>
                                        handleDeleteRole(role)
                                    }
                                >
                                    {deletingRoleId === role._id
                                        ? "Deleting..."
                                        : "Delete"}
                                </button>
                            </div>

                            <div className="role-permission-grid">
                                {Object.entries(permissionLabels).map(
                                    ([permission, label]) => (
                                        <label key={permission}>
                                            <input
                                                type="checkbox"
                                                checked={Boolean(
                                                    role.permissions[permission]
                                                )}
                                                disabled={
                                                    savingRoleId === role._id
                                                }
                                                onChange={() =>
                                                    handleRolePermissionChange(
                                                        role._id,
                                                        permission
                                                    )
                                                }
                                            />

                                            {label}
                                        </label>
                                    )
                                )}
                            </div>

                            <button
                                type="button"
                                disabled={
                                    savingRoleId === role._id ||
                                    deletingRoleId === role._id
                                }
                                onClick={() =>
                                    handlePermissionUpdate(role)
                                }
                            >
                                {savingRoleId === role._id
                                    ? "Saving..."
                                    : "Save Permissions"}
                            </button>

                        </div>
                    ))
                )}
            </div>

        </div>
    );
};

export default RoleManagement;
