
import { useEffect, useState } from "react";

import {
    getServerMembers,
    removeServerMember,
    setServerMemberRole
} from "../../services/serverService";

import {
    getServerRoles,
    assignRole,
    removeRole
} from "../../services/roleService";

import MemberList from "./MemberList";

const ServerMembers = ({ serverId, currentUser }) => {
    const [members, setMembers] = useState([]);
    const [roles, setRoles] = useState([]);

    const [loading, setLoading] = useState(true);
    const [rolesLoading, setRolesLoading] = useState(true);

    const [error, setError] = useState("");
    const [removingUserId, setRemovingUserId] = useState("");
    const [updatingRoleUserId, setUpdatingRoleUserId] = useState("");
    const [updatingAdminUserId, setUpdatingAdminUserId] = useState("");

    // GET SERVER MEMBERS
    const fetchMembers = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await getServerMembers(serverId);
            setMembers(response.members || []);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to load server members."
            );
        } finally {
            setLoading(false);
        }
    };

    // GET SERVER ROLES
    const fetchRoles = async () => {
        try {
            setRolesLoading(true);

            const response = await getServerRoles(serverId);
            setRoles(response.roles || []);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to load server roles."
            );
        } finally {
            setRolesLoading(false);
        }
    };

    // LOAD MEMBERS AND ROLES
    useEffect(() => {
        if (serverId) {
            fetchMembers();
            fetchRoles();
        } else {
            setLoading(false);
            setRolesLoading(false);
            setError("Server ID is missing.");
        }
    }, [serverId]);

    // REMOVE SERVER MEMBER
    const handleRemoveMember = async (userId) => {
        const confirmed = window.confirm(
            "Are you sure you want to remove this member?"
        );

        if (!confirmed) return;

        try {
            setRemovingUserId(userId);
            setError("");

            await removeServerMember(serverId, userId);
            await fetchMembers();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to remove member."
            );
        } finally {
            setRemovingUserId("");
        }
    };

    const handleSetMemberRole = async (userId, role) => {
        try {
            setUpdatingAdminUserId(userId);
            setError("");

            await setServerMemberRole(serverId, userId, role);
            await fetchMembers();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to update administrator privileges."
            );
        } finally {
            setUpdatingAdminUserId("");
        }
    };

    // ASSIGN CUSTOM ROLE
    const handleAssignRole = async (userId, roleId) => {
        if (!roleId) {
            setError("Please select a role.");
            return;
        }

        try {
            setUpdatingRoleUserId(userId);
            setError("");

            await assignRole(serverId, userId, roleId);

            await fetchMembers();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to assign role."
            );
        } finally {
            setUpdatingRoleUserId("");
        }
    };

    // REMOVE CUSTOM ROLE
    const handleRemoveRole = async (userId, roleId) => {
        try {
            setUpdatingRoleUserId(userId);
            setError("");

            await removeRole(serverId, userId, roleId);

            await fetchMembers();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to remove role."
            );
        } finally {
            setUpdatingRoleUserId("");
        }
    };

    // CHECK CURRENT USER PERMISSIONS
    const currentMembership = members.find(
        (member) => member.user?._id === currentUser?._id
    );

    const canManageRoles = Boolean(
        currentMembership?.permissions?.manageRoles
    );

    const isServerOwner = currentMembership?.role === "owner";
    const canManageMembers = Boolean(
        currentMembership?.permissions?.manageMembers
    );

    const memberUser = {
        ...currentUser,
        isServerOwner,
        canManageRoles,
        canManageMembers
    };

    return (
        <div className="server-members-page">

            <div className="content-heading">
                <div>
                    <h2>Server Members</h2>
                    <p>View and manage members of this server.</p>
                </div>

                <span className="member-count">
                    {members.length} Members
                </span>
            </div>

            {error && (
                <p className="dashboard-error">{error}</p>
            )}

            <MemberList
                members={members}
                roles={roles}
                loading={loading}
                error=""
                rolesLoading={rolesLoading}
                currentUser={memberUser}
                onRemove={handleRemoveMember}
                onAssignRole={handleAssignRole}
                onRemoveRole={handleRemoveRole}
                onSetMemberRole={handleSetMemberRole}
                updatingRoleUserId={updatingRoleUserId}
                updatingAdminUserId={updatingAdminUserId}
                removingUserId={removingUserId}
            />

        </div>
    );
};

export default ServerMembers;
