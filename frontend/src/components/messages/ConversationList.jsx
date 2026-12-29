import UserPresence from "../presence/UserPresence";

const ConversationList = ({
    conversations,
    currentUser,
    selectedConversation,
    onConversationClick,
    loading,
    error
}) => {

    if (loading) {
        return <p>Loading conversations...</p>;
    }

    if (error) {
        return <p className="dashboard-error">{error}</p>;
    }

    return (
        <div>

            

            {!conversations || conversations.length === 0 ? (

                <div className="empty-servers">
                    <h3>No conversations yet</h3>
                    <p>Start a conversation with another member.</p>
                </div>

            ) : (

                <div className="conversation-list">

                    {conversations.map((conversation) => {

                        const otherUser = conversation.participants.find(
                            (participant) =>
                                participant._id !== currentUser?._id
                        );

                        if (!otherUser) return null;

                        return (
                            <div
                                key={conversation._id}
                                className={`conversation-card ${
                                    selectedConversation?._id === conversation._id
                                        ? "active"
                                        : ""
                                }`}
                                onClick={() => onConversationClick(conversation)}
                            >
                                <div className="conversation-avatar">
                                    {otherUser.name?.charAt(0).toUpperCase()}
                                </div>

                                <div className="conversation-info">
                                    <h3>{otherUser.name}</h3>
                                    <p>@{otherUser.username}</p>
                                    <UserPresence userId={otherUser._id} />
                                </div>
                            </div>
                        );
                    })}

                </div>
            )}

        </div>
    );
};

export default ConversationList;
