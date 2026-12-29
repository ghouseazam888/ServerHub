
import MemberCard from "./MemberCard";

const MemberList = ({
    members,
    loading,
    error,
    currentUser,
    onRemove,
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
                    currentUser={currentUser}
                    onRemove={onRemove}
                    onRemoveRole={onRemoveRole}
                    updatingRoleUserId={updatingRoleUserId}
                    removingUserId={removingUserId}
                />
            ))}
        </div>
    );
};

export default MemberList;
