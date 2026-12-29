
import MemberCard from "./MemberCard";

const MemberList = ({
    members,
    roles,
    loading,
    error,
    rolesLoading,
    currentUser,
    onRemove,
    onAssignRole,
    onRemoveRole,
    updatingRoleUserId,
    removingUserId
}) => {

    if (loading) {
        return <p>Loading members...</p>;
    }

    if (error) {
        return <p className="dashboard-error">{error}</p>;
    }

    if (!members || members.length === 0) {
        return (
            <div className="empty-servers">
                <h3>No members found</h3>
                <p>This server doesn't have any members yet.</p>
            </div>
        );
    }

    return (
        <div className="member-list">
            {members.map((member) => (
                <MemberCard
                    key={member.membershipId}
                    member={member}
                    roles={roles}
                    rolesLoading={rolesLoading}
                    currentUser={currentUser}
                    onRemove={onRemove}
                    onAssignRole={onAssignRole}
                    onRemoveRole={onRemoveRole}
                    updatingRoleUserId={updatingRoleUserId}
                    removingUserId={removingUserId}
                />
            ))}
        </div>
    );
};

export default MemberList;
