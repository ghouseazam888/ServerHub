import { useState } from "react";
import ReportButton from "../reports/ReportButton";

const ChannelList = ({
    channels,
    loading,
    error,
    onChannelClick,
    onEditChannel,
    onDeleteChannel,
    selectedChannelId,
    canEditChannels = false,
    canDeleteChannels = false
}) => {
    const [editingChannelId, setEditingChannelId] = useState("");
    const [editName, setEditName] = useState("");
    const [editDescription, setEditDescription] = useState("");
    const [confirmDeleteId, setConfirmDeleteId] = useState("");
    const [busyChannelId, setBusyChannelId] = useState("");
    const [actionError, setActionError] = useState("");
    const [collapsedSections, setCollapsedSections] = useState({});

    const startEditing = (event, channel) => {
        event.stopPropagation();
        setActionError("");
        setConfirmDeleteId("");
        setEditingChannelId(channel._id);
        setEditName(channel.name || "");
        setEditDescription(channel.description || "");
    };

    const handleSave = async (event, channel) => {
        event.preventDefault();
        event.stopPropagation();

        if (!editName.trim()) {
            setActionError("Channel name cannot be empty.");
            return;
        }

        try {
            setBusyChannelId(channel._id);
            setActionError("");
            await onEditChannel(channel, {
                name: editName,
                description: editDescription
            });
            setEditingChannelId("");
        } catch (saveError) {
            setActionError(
                saveError.response?.data?.message ||
                "Failed to update channel."
            );
        } finally {
            setBusyChannelId("");
        }
    };

    const handleDelete = async (event, channel) => {
        event.stopPropagation();

        try {
            setBusyChannelId(channel._id);
            setActionError("");
            await onDeleteChannel(channel);
            setConfirmDeleteId("");
        } catch (deleteError) {
            setActionError(
                deleteError.response?.data?.message ||
                "Failed to delete channel."
            );
        } finally {
            setBusyChannelId("");
        }
    };

    const toggleSection = (section) => {
        setCollapsedSections((previous) => ({
            ...previous,
            [section]: !previous[section]
        }));
    };

    const renderChannel = (channel) => {
        const isEditing = editingChannelId === channel._id;
        const isConfirmingDelete = confirmDeleteId === channel._id;
        const isBusy = busyChannelId === channel._id;

        return (
            <div
                key={channel._id}
                className={`channel-card${isEditing ? " is-editing" : ""}${
                    selectedChannelId === channel._id ? " is-selected" : ""
                }`}
                onClick={() => {
                    if (!isEditing && !isConfirmingDelete) {
                        onChannelClick(channel);
                    }
                }}
            >
                <div className="channel-card-icon" aria-hidden="true">
                    {channel.type === "voice"
                        ? "◖))"
                        : channel.name?.trim().charAt(0).toUpperCase() || "#"}
                </div>

                {isEditing ? (
                    <form
                        className="channel-inline-edit"
                        onClick={(event) => event.stopPropagation()}
                        onSubmit={(event) => handleSave(event, channel)}
                    >
                        <label>
                            Channel name
                            <input
                                autoFocus
                                type="text"
                                value={editName}
                                onChange={(event) => setEditName(event.target.value)}
                                maxLength={50}
                                required
                            />
                        </label>
                        <label>
                            Description
                            <textarea
                                value={editDescription}
                                onChange={(event) => setEditDescription(event.target.value)}
                                rows={2}
                                maxLength={200}
                            />
                        </label>
                        <div className="channel-card-actions">
                            <ReportButton
                                targetType="channel"
                                targetId={channel._id}
                            />
                            <button
                                type="submit"
                                className="edit-channel-button"
                                disabled={isBusy}
                            >
                                {isBusy ? "Saving..." : "Save"}
                            </button>
                            <button
                                type="button"
                                className="channel-cancel-button"
                                disabled={isBusy}
                                onClick={() => {
                                    setEditingChannelId("");
                                    setActionError("");
                                }}
                            >
                                Cancel
                            </button>
                        </div>
                    </form>
                ) : (
                    <>
                        <div className="channel-card-info">
                            <h3>{channel.name}</h3>
                            {channel.type === "voice" && (
                                <p>
                                    {channel.description || "Voice channel"}
                                </p>
                            )}
                        </div>

                        {isConfirmingDelete ? (
                            <div
                                className="channel-delete-confirm"
                                role="group"
                                aria-label={`Confirm deletion of ${channel.name}`}
                                onClick={(event) => event.stopPropagation()}
                            >
                                <span>Delete {channel.name}?</span>
                                <button
                                    type="button"
                                    className="delete-channel-button"
                                    disabled={isBusy}
                                    onClick={(event) => handleDelete(event, channel)}
                                >
                                    {isBusy ? "Deleting..." : "Confirm"}
                                </button>
                                <button
                                    type="button"
                                    className="channel-cancel-button"
                                    disabled={isBusy}
                                    onClick={() => {
                                        setConfirmDeleteId("");
                                        setActionError("");
                                    }}
                                >
                                    Cancel
                                </button>
                            </div>
                        ) : (
                            (canEditChannels || canDeleteChannels) && (
                                <div className="channel-card-actions">
                                    {canEditChannels && (
                                        <button
                                            type="button"
                                            className="edit-channel-button"
                                            onClick={(event) => startEditing(event, channel)}
                                        >
                                            Edit
                                        </button>
                                    )}
                                    {canDeleteChannels && (
                                        <button
                                            type="button"
                                            className="delete-channel-button"
                                            onClick={(event) => {
                                                event.stopPropagation();
                                                setActionError("");
                                                setEditingChannelId("");
                                                setConfirmDeleteId(channel._id);
                                            }}
                                        >
                                            Delete
                                        </button>
                                    )}
                                </div>
                            )
                        )}
                    </>
                )}
            </div>
        );
    };

    if (loading) {
        return <p>Loading channels...</p>;
    }

    if (error) {
        return <p className="dashboard-error">{error}</p>;
    }

    const textChannels = (channels || []).filter(
        (channel) => channel.type !== "voice"
    );
    const voiceChannels = (channels || []).filter(
        (channel) => channel.type === "voice"
    );

    const renderSection = (section, sectionChannels) => {
        const isVoiceSection = section === "Voice Channels";
        const collapsed = Boolean(collapsedSections[section]);

        return (
            <section className="channel-section" key={section}>
                <button
                    type="button"
                    className="channel-section-heading"
                    aria-expanded={!collapsed}
                    onClick={() => toggleSection(section)}
                >
                    <span className={`channel-section-chevron${collapsed ? " is-collapsed" : ""}`}>
                        ▾
                    </span>
                    <span>{section}</span>
                    <span className="channel-section-count">{sectionChannels.length}</span>
                </button>
                {!collapsed && (
                    <div className="channel-section-items">
                        {sectionChannels.length > 0
                            ? sectionChannels.map(renderChannel)
                            : (
                                <p className="channel-section-empty">
                                    {isVoiceSection
                                        ? "No voice channels yet."
                                        : "No text channels yet."}
                                </p>
                            )}
                    </div>
                )}
            </section>
        );
    };

    return (
        <div className="channel-list">
            {actionError && (
                <p className="channel-action-error" role="alert">
                    {actionError}
                </p>
            )}
            {renderSection("Text Channels", textChannels)}
            {renderSection("Voice Channels", voiceChannels)}
        </div>
    );
};

export default ChannelList;
