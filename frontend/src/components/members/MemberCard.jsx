
import ReportButton from "../reports/ReportButton";
import UserPresence from "../presence/UserPresence";

const MemberCard = ({
    member,
    currentUser,
    onRemove,
    onRemoveRole,
    onSetMemberRole,
    updatingRoleUserId,
    updatingMemberRoleUserId,
    removingUserId
}) => {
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

    const canSetMemberRole =
        currentUser?.isSystemAdmin &&
        !isSelf &&
        member.role !== "owner";

    const isUpdatingRole = updatingRoleUserId === user?._id;
    const isUpdatingMemberRole = updatingMemberRoleUserId === user?._id;
    const assignedRoles = member.roles || [];

    const formatDate = (date) => {
        return new Date(date).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric"
        });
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

                {user.isSystemAdmin && (
                    <span className="system-administrator-badge">
                        System Administrator
                    </span>
                )}

                <UserPresence userId={user._id} />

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
                    {member.role === "admin" ? "Administrator" : member.role}
                </span>

                <p>Joined: {formatDate(member.joinedAt)}</p>

                {canSetMemberRole && (
                    <button
                        type="button"
                        className="member-admin-button"
                        disabled={isUpdatingMemberRole}
                        onClick={() =>
                            onSetMemberRole(
                                user._id,
                                member.role === "admin" ? "member" : "admin"
                            )
                        }
                    >
                        {isUpdatingMemberRole
                            ? "Updating..."
                            : member.role === "admin"
                                ? "Remove Administrator"
                                : "Make Administrator"}
                    </button>
                )}

                {canRemove && (
                    <button
                        className="remove-member-button"
                        disabled={removingUserId === user._id}
                        onClick={() => onRemove(user._id, user.name)}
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
