
import { useEffect, useLayoutEffect, useRef, useState } from "react";

import socket from "../../socket/socket";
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
    const [hasMoreMessages, setHasMoreMessages] = useState(true);
    const [loadingOlderMessages, setLoadingOlderMessages] = useState(false);
    const [content, setContent] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [isTyping, setIsTyping] = useState(false);
    const messagesContainerRef = useRef(null);
    const channelIdRef = useRef(channel?._id);
    const loadingOlderRef = useRef(false);
    const atBottomRef = useRef(true);
    const scrollRestoreRef = useRef(null);
    const typingTimeout = useRef(null);
    const remoteTypingTimeout = useRef(null);

    useLayoutEffect(() => {
        channelIdRef.current = channel?._id;

        const container = messagesContainerRef.current;

        if (!container) return;

        if (scrollRestoreRef.current) {
            const previousPosition = scrollRestoreRef.current;
            container.scrollTop =
                previousPosition.scrollTop +
                container.scrollHeight -
                previousPosition.scrollHeight;
            scrollRestoreRef.current = null;
            atBottomRef.current =
                container.scrollHeight -
                container.scrollTop -
                container.clientHeight <= 80;
            return;
        }

        if (atBottomRef.current) {
            container.scrollTop = container.scrollHeight;
        }
    }, [messages, channel?._id]);

    const loadOlderMessages = async () => {
        const channelId = channel?._id;
        const oldestMessage = messages[0];

        if (
            !channelId ||
            !oldestMessage ||
            !hasMoreMessages ||
            loadingOlderRef.current
        ) {
            return;
        }

        loadingOlderRef.current = true;
        setLoadingOlderMessages(true);

        try {
            const response = await getChannelMessages(
                channelId,
                oldestMessage
            );

            if (String(channelIdRef.current) !== String(channelId)) return;

            const olderMessages = response.messages || [];
            if (olderMessages.length > 0) {
                const container = messagesContainerRef.current;
                if (container) {
                    scrollRestoreRef.current = {
                        scrollTop: container.scrollTop,
                        scrollHeight: container.scrollHeight
                    };
                }

                setMessages((previousMessages) => {
                    const existingIds = new Set(
                        previousMessages.map((message) => String(message._id))
                    );
                    const uniqueOlderMessages = olderMessages.filter(
                        (message) => !existingIds.has(String(message._id))
                    );

                    return [...uniqueOlderMessages, ...previousMessages];
                });
            }

            setHasMoreMessages(Boolean(response.hasMore));
        } catch (error) {
            if (String(channelIdRef.current) === String(channelId)) {
                setError(
                    error.response?.data?.message ||
                    "Failed to load older messages"
                );
            }
        } finally {
            if (String(channelIdRef.current) === String(channelId)) {
                loadingOlderRef.current = false;
                setLoadingOlderMessages(false);
            }
        }
    };

    const handleMessagesScroll = () => {
        const container = messagesContainerRef.current;
        if (!container) return;

        atBottomRef.current =
            container.scrollHeight -
            container.scrollTop -
            container.clientHeight <= 80;

        if (
            container.scrollTop <= 40 &&
            container.scrollHeight > container.clientHeight + 1
        ) {
            loadOlderMessages();
        }
    };

    useEffect(() => {

        if (!channel?._id) return;

        let active = true;

        const channelId = channel._id;
        loadingOlderRef.current = false;
        atBottomRef.current = true;
        scrollRestoreRef.current = null;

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
                setHasMoreMessages(true);
                setLoadingOlderMessages(false);
                setError("");

                const response = await getChannelMessages(channelId);

                if (active) {
                    setMessages(response.messages || []);
                    setHasMoreMessages(Boolean(response.hasMore));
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
        atBottomRef.current = true;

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
            <div
                className="direct-message-messages"
                ref={messagesContainerRef}
                onScroll={handleMessagesScroll}
            >

                {!loading && hasMoreMessages && messages.length > 0 && (
                    <button
                        type="button"
                        className="message-history-button"
                        onClick={loadOlderMessages}
                        disabled={loadingOlderMessages}
                    >
                        {loadingOlderMessages
                            ? "Loading older messages..."
                            : "Load older messages"}
                    </button>
                )}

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
