
import { useState } from "react";
import ReportButton from "../reports/ReportButton";

const MemberCard = ({
    member,
    roles,
    rolesLoading,
    currentUser,
    onRemove,
    onAssignRole,
    onRemoveRole,
    onSetMemberRole,
    updatingRoleUserId,
    updatingAdminUserId,
    removingUserId
}) => {
    const [selectedRoleId, setSelectedRoleId] = useState("");

    const user = member.user;

    const isSelf = currentUser?._id === user?._id;

    const canRemove =
        currentUser?.canManageMembers &&
        !isSelf &&
        member.role !== "owner";

    const canManageRoles =
        currentUser?.canManageRoles &&
        !isSelf &&
        member.role !== "owner";

    const isUpdatingRole = updatingRoleUserId === user?._id;
    const isUpdatingAdmin = updatingAdminUserId === user?._id;

    const assignedRoles = member.roles || [];

    const availableRoles = roles.filter(
        (role) =>
            !assignedRoles.some(
                (assignedRole) => assignedRole._id === role._id
            )
    );

    const formatDate = (date) => {
        return new Date(date).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric"
        });
    };

    const handleAssign = async () => {
        if (!selectedRoleId) return;

        await onAssignRole(user._id, selectedRoleId);

        setSelectedRoleId("");
    };

    return (
        <div className="member-card">

            <div className="member-avatar">
                {user.profileImage ? (
                    <img src={user.profileImage} alt={user.name} />
                ) : (
                    user.name?.charAt(0).toUpperCase()
                )}
            </div>

            <div className="member-info">
                <h3>{user.name}</h3>

                <p>@{user.username}</p>

                <span className={`member-status ${user.status?.toLowerCase()}`}>
                    {user.status}
                </span>

                <div className="assigned-roles">
                    {assignedRoles.length > 0 ? (
                        assignedRoles.map((role) => (
                            <span
                                className="member-role custom-role"
                                key={role._id}
                            >
                                {role.name}

                                {canManageRoles && (
                                    <button
                                        type="button"
                                        disabled={isUpdatingRole}
                                        onClick={() =>
                                            onRemoveRole(user._id, role._id)
                                        }
                                        title="Remove role"
                                    >
                                        ×
                                    </button>
                                )}
                            </span>
                        ))
                    ) : (
                        <span className="no-custom-role">
                            No custom roles
                        </span>
                    )}
                </div>
            </div>

            <div className="member-details">

                <span className={`member-role ${member.role}`}>
                    {member.role}
                </span>

                <p>Joined: {formatDate(member.joinedAt)}</p>

                {currentUser?.isServerOwner &&
                    !isSelf &&
                    member.role !== "owner" && (
                        <button
                            type="button"
                            className="member-admin-button"
                            disabled={isUpdatingAdmin}
                            onClick={() =>
                                onSetMemberRole(
                                    user._id,
                                    member.role === "admin" ? "member" : "admin"
                                )
                            }
                        >
                            {isUpdatingAdmin
                                ? "Updating..."
                                : member.role === "admin"
                                    ? "Remove Administrator"
                                    : "Make Administrator"}
                        </button>
                    )}

                {canManageRoles && (
                    <div className="assign-role-controls">

                        <select
                            value={selectedRoleId}
                            onChange={(e) =>
                                setSelectedRoleId(e.target.value)
                            }
                            disabled={rolesLoading || isUpdatingRole}
                        >
                            <option value="">
                                {rolesLoading
                                    ? "Loading roles..."
                                    : "Select a role"}
                            </option>

                            {availableRoles.map((role) => (
                                <option key={role._id} value={role._id}>
                                    {role.name}
                                </option>
                            ))}
                        </select>

                        <button
                            type="button"
                            onClick={handleAssign}
                            disabled={!selectedRoleId || isUpdatingRole}
                        >
                            {isUpdatingRole ? "Updating..." : "Assign"}
                        </button>

                    </div>
                )}

                {canRemove && (
                    <button
                        className="remove-member-button"
                        disabled={removingUserId === user._id}
                        onClick={() => onRemove(user._id)}
                    >
                        {removingUserId === user._id
                            ? "Removing..."
                            : "Remove Member"}
                    </button>
                )}

                {!isSelf && (
                    <ReportButton
                        targetType="user"
                        targetId={user._id}
                    />
                )}

            </div>

        </div>
    );
};

export default MemberCard;
