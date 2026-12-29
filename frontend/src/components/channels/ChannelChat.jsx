
import { useEffect, useRef, useState } from "react";

import socket from "../../socket/socket";
import ReportButton from "../reports/ReportButton";
import OwnMessageActions from "../messages/OwnMessageActions";

import {
    getChannelMessages,
    editMessage,
    deleteMessage
} from "../../services/messageService";

// Format message time
const formatMessageTime = (date) => {
    return new Date(date).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false
    });
};

// Format date separator
const formatChatDate = (date) => {
    const messageDate = new Date(date);
    const today = new Date();
    const yesterday = new Date();

    yesterday.setDate(today.getDate() - 1);

    if (messageDate.toDateString() === today.toDateString()) {
        return "Today";
    }

    if (messageDate.toDateString() === yesterday.toDateString()) {
        return "Yesterday";
    }

    return messageDate.toLocaleDateString([], {
        day: "numeric",
        month: "long",
        year: "numeric"
    });
};

const ChannelChat = ({
    channel,
    user,
    canSendMessages = true
}) => {

    const [messages, setMessages] = useState([]);
    const [content, setContent] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [isTyping, setIsTyping] = useState(false);
    const typingTimeout = useRef(null);
    const remoteTypingTimeout = useRef(null);

    useEffect(() => {

        if (!channel?._id) return;

        let active = true;

        const channelId = channel._id;

        const handleNewMessage = (message) => {

            if (!active) return;

            setMessages((previousMessages) => {

                const alreadyExists = previousMessages.some(
                    (item) => item._id === message._id
                );

                if (alreadyExists) return previousMessages;

                return [...previousMessages, message];
            });
        };

        const handleSocketError = (data) => {
            if (active) {
                setError(data.message || "Socket error occurred");
            }
        };

        const handleMessageDeleted = ({ messageId, channelId: deletedChannelId }) => {
            if (
                active &&
                String(deletedChannelId) === String(channelId)
            ) {
                setMessages((previous) =>
                    previous.filter(
                        (message) => String(message._id) !== String(messageId)
                    )
                );
            }
        };

        const handleMessageEdited = ({
            message,
            channelId: editedChannelId
        }) => {
            if (
                !active ||
                String(editedChannelId) !== String(channelId) ||
                !message?._id
            ) {
                return;
            }

            setMessages((previous) =>
                previous.map((item) =>
                    String(item._id) === String(message._id)
                        ? message
                        : item
                )
            );
        };

        const handleUserTyping = (data) => {
            if (!active || String(data.channelId) !== String(channelId)) {
                return;
            }

            if (String(data.userId) === String(user?._id)) {
                return;
            }

            const typing = Boolean(data.isTyping);
            setIsTyping(typing);

            if (remoteTypingTimeout.current) {
                clearTimeout(remoteTypingTimeout.current);
            }

            if (typing) {
                remoteTypingTimeout.current = setTimeout(() => {
                    setIsTyping(false);
                }, 3000);
            }
        };

        const joinChannel = () => {
            socket.emit("join_channel", { channelId });
        };

        socket.on("new_channel_message", handleNewMessage);
        socket.on("socket_error", handleSocketError);
        socket.on("channel_message_deleted", handleMessageDeleted);
        socket.on("channel_message_edited", handleMessageEdited);
        socket.on("user_typing", handleUserTyping);
        socket.on("connect", joinChannel);

        if (socket.connected) {
            joinChannel();
        } else {
            socket.connect();
        }

        const fetchMessages = async () => {

            try {
                setLoading(true);
                setError("");

                const response = await getChannelMessages(channelId);

                if (active) {
                    setMessages(response.messages || []);
                }

            } catch (error) {

                if (active) {
                    setError(
                        error.response?.data?.message ||
                        "Failed to load messages"
                    );
                }

            } finally {

                if (active) {
                    setLoading(false);
                }
            }
        };

        fetchMessages();

        return () => {

            active = false;

            socket.off("new_channel_message", handleNewMessage);
            socket.off("socket_error", handleSocketError);
            socket.off("channel_message_deleted", handleMessageDeleted);
            socket.off("channel_message_edited", handleMessageEdited);
            socket.off("user_typing", handleUserTyping);
            socket.off("connect", joinChannel);

            if (typingTimeout.current) {
                clearTimeout(typingTimeout.current);
            }

            if (remoteTypingTimeout.current) {
                clearTimeout(remoteTypingTimeout.current);
            }

            if (socket.connected) {
                socket.emit("typing", {
                    channelId,
                    isTyping: false
                });
                socket.emit("leave_channel", { channelId });
            }
        };

    }, [channel?._id, user?._id]);

    const handleTyping = (value) => {
        setContent(value);

        if (!socket.connected || !channel?._id) {
            return;
        }

        const typing = Boolean(value.trim());
        socket.emit("typing", {
            channelId: channel._id,
            isTyping: typing
        });

        if (typingTimeout.current) {
            clearTimeout(typingTimeout.current);
        }

        if (typing) {
            typingTimeout.current = setTimeout(() => {
                socket.emit("typing", {
                    channelId: channel._id,
                    isTyping: false
                });
            }, 1500);
        }
    };

    // Send channel message
    const handleSendMessage = (event) => {

        event.preventDefault();

        if (!canSendMessages || !content.trim() || !channel?._id) return;

        if (!socket.connected) {
            setError("Socket is not connected. Please try again.");
            return;
        }

        socket.emit("send_channel_message", {
            channelId: channel._id,
            content: content.trim()
        });

        socket.emit("typing", {
            channelId: channel._id,
            isTyping: false
        });

        setContent("");
        setError("");
    };

    const handleEditMessage = async (messageId, updatedContent) => {
        const response = await editMessage(messageId, updatedContent);
        setMessages((previous) =>
            previous.map((message) =>
                String(message._id) === String(messageId)
                    ? response.data
                    : message
            )
        );
    };

    const handleDeleteMessage = async (messageId) => {
        await deleteMessage(messageId);
        setMessages((previous) =>
            previous.filter(
                (message) => String(message._id) !== String(messageId)
            )
        );
    };

    if (!channel) {
        return <p>Select a channel to start chatting.</p>;
    }

    return (

        <div className="direct-message-chat">

            {/* Channel Header */}
            <div className="direct-message-header">

                <div className="conversation-avatar">
                    {channel.name?.charAt(0).toUpperCase() || "#"}
                </div>

                <div>
                    <h2>{channel.name}</h2>
                    <p>{channel.description || "Channel conversation"}</p>
                </div>

            </div>

            {/* Messages */}
            <div className="direct-message-messages">

                {loading ? (

                    <p className="chat-loading">Loading messages...</p>

                ) : messages.length === 0 ? (

                    <div className="chat-empty">
                        <h3>Welcome to {channel.name}!</h3>
                        <p>Start the conversation.</p>
                    </div>

                ) : (

                    messages.map((message, index) => {

                        const senderId =
                            message.sender?._id || message.sender;

                        const isOwnMessage =
                            senderId?.toString() === user?._id?.toString();

                        const currentDate = new Date(
                            message.createdAt
                        ).toDateString();

                        const previousDate = index > 0
                            ? new Date(
                                messages[index - 1].createdAt
                            ).toDateString()
                            : null;

                        const showDate = currentDate !== previousDate;

                        return (

                            <div key={message._id}>

                                {showDate && (
                                    <div className="chat-date-separator">
                                        <span>
                                            {formatChatDate(message.createdAt)}
                                        </span>
                                    </div>
                                )}

                                <div
                                    className={`direct-message-item ${
                                        isOwnMessage
                                            ? "own-message"
                                            : "other-message"
                                    }`}
                                >

                                    <div className="direct-message-bubble">

                                        {!isOwnMessage && (
                                            <strong className="message-sender">
                                                {message.sender?.name || "User"}
                                            </strong>
                                        )}

                                        {isOwnMessage ? (
                                            <OwnMessageActions
                                                message={message}
                                                onEdit={handleEditMessage}
                                                onDelete={handleDeleteMessage}
                                            />
                                        ) : (
                                            <p>{message.content}</p>
                                        )}

                                        <div className="direct-message-meta">

                                            <span>
                                                {message.createdAt
                                                    ? formatMessageTime(message.createdAt)
                                                    : ""}
                                            </span>

                                            {message.edited && (
                                                <small>edited</small>
                                            )}

                                        </div>

                                        {!isOwnMessage && (
                                            <ReportButton
                                                targetType="message"
                                                targetId={message._id}
                                            />
                                        )}

                                    </div>

                                </div>

                            </div>
                        );
                    })

                )}

            </div>

            {isTyping && (
                <div className="typing-indicator" role="status" aria-live="polite">
                    <span>Someone is typing</span>
                    <span className="typing-dots" aria-hidden="true">
                        <i></i>
                        <i></i>
                        <i></i>
                    </span>
                </div>
            )}

            {error && (
                <p className="error-message">{error}</p>
            )}

            {/* Message Input */}
            {canSendMessages ? (
                <form
                    className="direct-message-form"
                    onSubmit={handleSendMessage}
                >

                <input
                    type="text"
                    placeholder={`Message ${channel.name}`}
                    value={content}
                    onChange={(event) => handleTyping(event.target.value)}
                />

                <button
                    type="submit"
                    disabled={!content.trim()}
                >
                    Send
                </button>

                </form>
            ) : (
                <p>You do not have permission to send messages in this channel.</p>
            )}

        </div>
    );
};

export default ChannelChat;
