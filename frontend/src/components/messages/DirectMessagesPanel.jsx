
import { useEffect, useState } from "react";

import {
    getConversations,
    createOrGetConversation
} from "../../services/messageService";

import { searchUsers } from "../../services/userService";

import ConversationList from "./ConversationList";
import DirectMessageChat from "./DirectMessageChat";
import UserPresence from "../presence/UserPresence";

const DirectMessagesPanel = ({ currentUser }) => {

    const [conversations, setConversations] = useState([]);
    const [selectedConversation, setSelectedConversation] = useState(null);

    const [showNewMessage, setShowNewMessage] = useState(false);
    const [searchText, setSearchText] = useState("");
    const [users, setUsers] = useState([]);

    const [loading, setLoading] = useState(true);
    const [searching, setSearching] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    // Fetch conversations
    const fetchConversations = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await getConversations();

            setConversations(response.conversations || []);

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to load conversations"
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchConversations();
    }, []);

    // Search users
    const handleSearchUsers = async (event) => {
        event.preventDefault();

        if (!searchText.trim()) {
            setUsers([]);
            return;
        }

        try {
            setSearching(true);
            setError("");
            setUsers([]);

            const response = await searchUsers(searchText.trim());

            setUsers(response.users || []);

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to search users"
            );
        } finally {
            setSearching(false);
        }
    };

    // Start conversation
    const handleStartConversation = async (user) => {
        try {
            setError("");
            setMessage("");

            const response = await createOrGetConversation(user._id);

            const conversation = response.conversation;

            if (!conversation) {
                setError("Unable to create conversation.");
                return;
            }

            await fetchConversations();

            setSelectedConversation(conversation);

            setShowNewMessage(false);
            setSearchText("");
            setUsers([]);

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to start conversation"
            );
        }
    };

    return (
        <div className="direct-messages-page">

            <div className="direct-messages-sidebar">

                <h2>Direct Messages</h2>

                <button
                    type="button"
                    onClick={() => {
                        setShowNewMessage(!showNewMessage);
                        setError("");
                        setMessage("");
                    }}
                >
                    + New Message
                </button>

                {showNewMessage && (
                    <div className="new-message-section">

                        <h3>Start New Conversation</h3>

                        <form onSubmit={handleSearchUsers}>

                            <input
                                type="text"
                                placeholder="Search username..."
                                value={searchText}
                                onChange={(event) =>
                                    setSearchText(event.target.value)
                                }
                            />

                            <button type="submit" disabled={searching}>
                                {searching ? "Searching..." : "Search"}
                            </button>

                        </form>

                        {users.map((user) => (
                            <div
                                key={user._id}
                                className="search-user-item"
                            >
                                <div>
                                    <strong>{user.username}</strong>
                                    <p>{user.name}</p>
                                    <UserPresence userId={user._id} />
                                </div>

                                <button
                                    type="button"
                                    onClick={() =>
                                        handleStartConversation(user)
                                    }
                                >
                                    Message
                                </button>
                            </div>
                        ))}

                        {users.length === 0 && searchText && !searching && (
                            <p>No users found. Try another username.</p>
                        )}

                    </div>
                )}

                {error && (
                    <p className="dashboard-error">{error}</p>
                )}

                <ConversationList
                    conversations={conversations}
                    currentUser={currentUser}
                    selectedConversation={selectedConversation}
                    onConversationClick={setSelectedConversation}
                    loading={loading}
                    error=""
                />

            </div>

            <div className="direct-messages-content">

                {selectedConversation ? (
                    <DirectMessageChat
                        conversation={selectedConversation}
                        currentUser={currentUser}
                    />
                ) : (
                    <div className="direct-message-placeholder">
                        <h2>Your Messages</h2>
                        <p>Select a conversation to start chatting.</p>
                    </div>
                )}

            </div>

        </div>
    );
};

export default DirectMessagesPanel;
