
import { useEffect, useState } from "react";

import {
    getServerMembers,
    removeServerMember,
    setServerMemberRole
} from "../../services/serverService";

import { removeRole } from "../../services/roleService";

import MemberList from "./MemberList";

const ServerMembers = ({ serverId, currentUser }) => {
    const [members, setMembers] = useState([]);
    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");
    const [removingUserId, setRemovingUserId] = useState("");
    const [updatingMemberRoleUserId, setUpdatingMemberRoleUserId] = useState("");
    const [updatingRoleUserId, setUpdatingRoleUserId] = useState("");
    const [memberToRemove, setMemberToRemove] = useState(null);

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

    // LOAD MEMBERS
    useEffect(() => {
        if (serverId) {
            fetchMembers();
        } else {
            setLoading(false);
            setError("Server ID is missing.");
        }
    }, [serverId]);

    // REMOVE SERVER MEMBER
    const handleRemoveMember = (userId, userName) => {
        setMemberToRemove({ userId, userName });
    };

    const confirmRemoveMember = async () => {
        if (!memberToRemove) return;
        try {
            setRemovingUserId(memberToRemove.userId);
            setError("");

            await removeServerMember(serverId, memberToRemove.userId);
            await fetchMembers();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to remove member."
            );
        } finally {
            setRemovingUserId("");
            setMemberToRemove(null);
        }
    };

    const handleSetMemberRole = async (userId, role) => {
        try {
            setUpdatingMemberRoleUserId(userId);
            setError("");

            await setServerMemberRole(serverId, userId, role);
            await fetchMembers();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to update member role."
            );
        } finally {
            setUpdatingMemberRoleUserId("");
        }
    };

    useEffect(() => {
        if (!memberToRemove) return undefined;

        const handleKeyDown = (event) => {
            if (event.key === "Escape" && !removingUserId) {
                setMemberToRemove(null);
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [memberToRemove, removingUserId]);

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
                loading={loading}
                error=""
                currentUser={memberUser}
                onRemove={handleRemoveMember}
                onRemoveRole={handleRemoveRole}
                onSetMemberRole={handleSetMemberRole}
                updatingRoleUserId={updatingRoleUserId}
                updatingMemberRoleUserId={updatingMemberRoleUserId}
                removingUserId={removingUserId}
            />

            {memberToRemove && (
                <div
                    className="system-admin-modal-backdrop"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget && !removingUserId) {
                            setMemberToRemove(null);
                        }
                    }}
                >
                    <section
                        className="system-admin-confirm-dialog"
                        role="alertdialog"
                        aria-modal="true"
                        aria-labelledby="remove-member-confirm-title"
                        aria-describedby="remove-member-confirm-description"
                    >
                        <div
                            className="system-admin-confirm-icon"
                            aria-hidden="true"
                        >
                            !
                        </div>
                        <h2 id="remove-member-confirm-title">
                            Remove this member?
                        </h2>
                        <p id="remove-member-confirm-description">
                            {memberToRemove.userName} will lose access to this server.
                        </p>
                        <div className="system-admin-confirm-actions">
                            <button
                                type="button"
                                className="system-admin-confirm-cancel"
                                onClick={() => setMemberToRemove(null)}
                                disabled={Boolean(removingUserId)}
                                autoFocus
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                className="system-admin-confirm-button is-danger"
                                onClick={confirmRemoveMember}
                                disabled={Boolean(removingUserId)}
                            >
                                {removingUserId ? "Removing..." : "Remove Member"}
                            </button>
                        </div>
                    </section>
                </div>
            )}

        </div>
    );
};

export default ServerMembers;
