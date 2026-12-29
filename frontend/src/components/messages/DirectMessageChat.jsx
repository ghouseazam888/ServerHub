
import { useEffect, useLayoutEffect, useRef, useState } from "react";

import socket from "../../socket/socket";
import UserPresence from "../presence/UserPresence";
import OwnMessageActions from "./OwnMessageActions";

import {
    getDirectMessages,
    sendDirectMessage,
    editMessage,
    deleteMessage
} from "../../services/messageService";

const getEntityId = (value) => {
    if (value && typeof value === "object" && "_id" in value) {
        return value._id?.toString();
    }

    return value?.toString();
};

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

const DirectMessageChat = ({
    conversation,
    currentUser
}) => {

    const [messages, setMessages] = useState([]);
    const [hasMoreMessages, setHasMoreMessages] = useState(true);
    const [loadingOlderMessages, setLoadingOlderMessages] = useState(false);
    const [content, setContent] = useState("");
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);
    const [error, setError] = useState("");
    const [isTyping, setIsTyping] = useState(false);

    const messagesContainerRef = useRef(null);
    const conversationIdRef = useRef(conversation?._id);
    const loadingOlderRef = useRef(false);
    const atBottomRef = useRef(true);
    const scrollRestoreRef = useRef(null);
    const typingTimeout = useRef(null);
    const remoteTypingTimeout = useRef(null);

    const currentUserId = currentUser?._id?.toString();

    useLayoutEffect(() => {
        conversationIdRef.current = conversation?._id;

        const messagesContainer = messagesContainerRef.current;

        if (!messagesContainer) return;

        if (scrollRestoreRef.current) {
            const previousPosition = scrollRestoreRef.current;
            messagesContainer.scrollTop =
                previousPosition.scrollTop +
                messagesContainer.scrollHeight -
                previousPosition.scrollHeight;
            scrollRestoreRef.current = null;
            atBottomRef.current =
                messagesContainer.scrollHeight -
                messagesContainer.scrollTop -
                messagesContainer.clientHeight <= 80;
            return;
        }

        if (atBottomRef.current) {
            messagesContainer.scrollTop = messagesContainer.scrollHeight;
        }
    }, [messages, conversation?._id]);

    const loadOlderMessages = async () => {
        const conversationId = conversation?._id;
        const oldestMessage = messages[0];

        if (
            !conversationId ||
            !oldestMessage ||
            !hasMoreMessages ||
            loadingOlderRef.current
        ) {
            return;
        }

        loadingOlderRef.current = true;
        setLoadingOlderMessages(true);

        try {
            const response = await getDirectMessages(
                conversationId,
                oldestMessage
            );

            if (
                String(conversationIdRef.current) !==
                String(conversationId)
            ) {
                return;
            }

            const olderMessages = response.messages || [];
            if (olderMessages.length > 0) {
                const messagesContainer = messagesContainerRef.current;
                if (messagesContainer) {
                    scrollRestoreRef.current = {
                        scrollTop: messagesContainer.scrollTop,
                        scrollHeight: messagesContainer.scrollHeight
                    };
                }

                olderMessages.forEach((message) => {
                    if (getEntityId(message.sender) !== currentUserId) {
                        socket.emit("message_delivered", {
                            messageId: message._id
                        });
                    }
                });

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
            if (
                String(conversationIdRef.current) ===
                String(conversationId)
            ) {
                setError(
                    error.response?.data?.message ||
                    "Failed to load older messages"
                );
            }
        } finally {
            if (
                String(conversationIdRef.current) ===
                String(conversationId)
            ) {
                loadingOlderRef.current = false;
                setLoadingOlderMessages(false);
            }
        }
    };

    const handleMessagesScroll = () => {
        const messagesContainer = messagesContainerRef.current;
        if (!messagesContainer) return;

        atBottomRef.current =
            messagesContainer.scrollHeight -
            messagesContainer.scrollTop -
            messagesContainer.clientHeight <= 80;

        if (
            messagesContainer.scrollTop <= 40 &&
            messagesContainer.scrollHeight > messagesContainer.clientHeight + 1
        ) {
            loadOlderMessages();
        }
    };

    useEffect(() => {

        if (!conversation?._id) return;

        let active = true;

        const conversationId = conversation._id;
        loadingOlderRef.current = false;
        scrollRestoreRef.current = null;
        atBottomRef.current = true;

        // Update message list
        const handleNewMessage = (message) => {

            if (!active) return;

            const messageConversationId = getEntityId(message.conversation);

            if (messageConversationId !== conversationId.toString()) return;

            const senderId = getEntityId(message.sender);

            if (senderId !== currentUserId) {

                // Receiver confirms message delivery
                socket.emit("message_delivered", {
                    messageId: message._id
                });

                // Receiver confirms messages are read
                socket.emit("message_read", {
                    chatId: conversationId,
                    chatType: "conversation"
                });
            }

            setMessages((previousMessages) => {

                const alreadyExists = previousMessages.some(
                    (item) => String(item._id) === String(message._id)
                );

                if (alreadyExists) return previousMessages;

                return [...previousMessages, message];
            });
        };

        // Handle typing indicator
        const handleUserTyping = (data) => {

            if (!active) return;

            if (
                String(data.conversationId) === String(conversationId) &&
                String(data.userId) !== currentUserId
            ) {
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
            }
        };

        // Handle delivered and read receipts
        const handleReceiptUpdate = (data) => {

            if (!active) return;

            setMessages((previousMessages) => {

                return previousMessages.map((message) => {

                    // Update delivery receipt for one message
                    if (
                        data.receiptType === "delivered" &&
                        String(message._id) === String(data.messageId)
                    ) {

                        const alreadyDelivered = (
                            message.deliveredTo || []
                        ).some(
                            receipt =>
                                getEntityId(receipt.user) ===
                                getEntityId(data.userId)
                        );

                        if (alreadyDelivered) return message;

                        return {
                            ...message,
                            deliveredTo: [
                                ...(message.deliveredTo || []),
                                { user: data.userId, at: new Date() }
                            ]
                        };
                    }

                    // Update read receipts
                    if (
                        data.receiptType === "read" &&
                        getEntityId(message.sender) === currentUserId &&
                        getEntityId(message.conversation) === String(conversationId)
                    ) {

                        const alreadyRead = (
                            message.readBy || []
                        ).some(
                            receipt =>
                                getEntityId(receipt.user) ===
                                getEntityId(data.userId)
                        );

                        if (alreadyRead) return message;

                        return {
                            ...message,
                            readBy: [
                                ...(message.readBy || []),
                                { user: data.userId, at: new Date() }
                            ]
                        };
                    }

                    return message;
                });
            });
        };

        const handleMessageEdited = ({ conversationId: editedConversationId, message }) => {
            if (
                !active ||
                String(editedConversationId) !== String(conversationId) ||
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

        const handleMessageDeleted = ({
            conversationId: deletedConversationId,
            messageId
        }) => {
            if (
                !active ||
                String(deletedConversationId) !== String(conversationId)
            ) {
                return;
            }

            setMessages((previous) =>
                previous.filter(
                    (item) => String(item._id) !== String(messageId)
                )
            );
        };

        const handleSocketError = (data) => {

            if (active) {
                setError(data.message || "Socket error occurred");
            }
        };

        const joinConversation = () => {

            socket.emit("join_conversation", {
                conversationId
            });
        };

        socket.on("new_direct_message", handleNewMessage);
        socket.on("user_typing", handleUserTyping);
        socket.on("message_receipt_updated", handleReceiptUpdate);
        socket.on("direct_message_edited", handleMessageEdited);
        socket.on("direct_message_deleted", handleMessageDeleted);
        socket.on("socket_error", handleSocketError);
        socket.on("connect", joinConversation);

        if (socket.connected) {
            joinConversation();
        } else {
            socket.connect();
        }

        // Fetch messages
        const fetchMessages = async () => {

            try {

                setLoading(true);
                setHasMoreMessages(true);
                setLoadingOlderMessages(false);
                setError("");

                const response = await getDirectMessages(conversationId);

                if (active) {

                    const fetchedMessages = response.messages || [];

                    setMessages(fetchedMessages);
                    setHasMoreMessages(Boolean(response.hasMore));

                    // Confirm delivery of received messages
                    fetchedMessages.forEach((message) => {

                        if (
                            getEntityId(message.sender) !== currentUserId
                        ) {
                            socket.emit("message_delivered", {
                                messageId: message._id
                            });
                        }
                    });

                    // Opening conversation marks messages as read
                    socket.emit("message_read", {
                        chatId: conversationId,
                        chatType: "conversation"
                    });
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

            socket.off("new_direct_message", handleNewMessage);
            socket.off("user_typing", handleUserTyping);
            socket.off("message_receipt_updated", handleReceiptUpdate);
            socket.off("direct_message_edited", handleMessageEdited);
            socket.off("direct_message_deleted", handleMessageDeleted);
            socket.off("socket_error", handleSocketError);
            socket.off("connect", joinConversation);

            if (typingTimeout.current) {
                clearTimeout(typingTimeout.current);
            }

            if (remoteTypingTimeout.current) {
                clearTimeout(remoteTypingTimeout.current);
            }

            socket.emit("typing", {
                conversationId,
                isTyping: false
            });

            socket.emit("leave_conversation", {
                conversationId
            });
        };

    }, [conversation?._id, currentUserId]);

    // Handle typing
    const handleTyping = (value) => {

        setContent(value);

        if (!socket.connected) return;

        socket.emit("typing", {
            conversationId: conversation._id,
            isTyping: Boolean(value.trim())
        });

        if (typingTimeout.current) {
            clearTimeout(typingTimeout.current);
        }

        if (value.trim()) {

            typingTimeout.current = setTimeout(() => {

                socket.emit("typing", {
                    conversationId: conversation._id,
                    isTyping: false
                });

            }, 1500);
        }
    };

    // Send message
    const handleSendMessage = async (event) => {

        event.preventDefault();

        if (!content.trim()) return;

        try {
            setSending(true);
            setError("");

            const response = await sendDirectMessage(
                conversation._id,
                content.trim()
            );
            const sentMessage = response.data;

            atBottomRef.current = true;
            setMessages((previousMessages) => {
                if (previousMessages.some(
                    (message) => String(message._id) === String(sentMessage._id)
                )) {
                    return previousMessages;
                }

                return [...previousMessages, sentMessage];
            });
            setContent("");

            if (socket.connected) {
                socket.emit("typing", {
                    conversationId: conversation._id,
                    isTyping: false
                });
            }
        } catch (error) {
            setError(
                error.response?.data?.message ||
                "Failed to send message. Please try again."
            );
        } finally {
            setSending(false);
        }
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

    // Message tick status
    const getMessageStatus = (message) => {

        const otherUserId = getEntityId(
            conversation.participants.find(
                participant => getEntityId(participant) !== currentUserId
            )
        );

        const isRead = (message.readBy || []).some(
            receipt => getEntityId(receipt.user) === otherUserId
        );

        const isDelivered = (message.deliveredTo || []).some(
            receipt => getEntityId(receipt.user) === otherUserId
        );

        if (isRead) {
            return {
                symbol: "✓✓",
                className: "message-seen"
            };
        }

        if (isDelivered) {
            return {
                symbol: "✓✓",
                className: "message-delivered"
            };
        }

        return {
            symbol: "✓",
            className: "message-sent"
        };
    };

    if (!conversation) {
        return <p>Select a conversation to start chatting.</p>;
    }

    const otherUser = conversation.participants.find(
        (participant) =>
            getEntityId(participant) !== currentUserId
    );

    return (
        <div className="direct-message-chat">

            {/* Chat Header */}
            <div className="direct-message-header">

                <div className="conversation-avatar">
                    {otherUser?.name?.charAt(0).toUpperCase()}
                </div>

                <div>
                    <h2>{otherUser?.name || "User"}</h2>
                    <p>@{otherUser?.username || "unknown"}</p>
                    {otherUser && (
                        <UserPresence userId={getEntityId(otherUser)} />
                    )}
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
                        <h3>No messages yet</h3>
                        <p>Start your conversation.</p>
                    </div>
                ) : (

                    messages.map((message, index) => {

                        const isOwnMessage =
                            getEntityId(message.sender) === currentUserId;

                        const currentDate = new Date(
                            message.createdAt
                        ).toDateString();

                        const previousDate = index > 0
                            ? new Date(
                                messages[index - 1].createdAt
                            ).toDateString()
                            : null;

                        const showDate = currentDate !== previousDate;

                        const status = isOwnMessage
                            ? getMessageStatus(message)
                            : null;

                        return (
                            <div key={String(message._id)}>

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

                                            {isOwnMessage && (
                                                <span
                                                    className={`message-ticks ${status.className}`}
                                                    title={
                                                        status.className === "message-seen"
                                                            ? "Seen"
                                                            : status.className === "message-delivered"
                                                                ? "Delivered"
                                                                : "Sent"
                                                    }
                                                >
                                                    {status.symbol}
                                                </span>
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
                    <span>{otherUser?.name || "User"} is typing</span>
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
            <form
                className="direct-message-form"
                onSubmit={handleSendMessage}
            >

                <input
                    type="text"
                    placeholder={`Message ${otherUser?.name || "user"}`}
                    value={content}
                    disabled={sending}
                    onChange={(event) => handleTyping(event.target.value)}
                />

                <button
                    type="submit"
                    disabled={!content.trim() || sending}
                >
                    {sending ? "Sending..." : "Send"}
                </button>

            </form>

        </div>
    );
};

export default DirectMessageChat;
