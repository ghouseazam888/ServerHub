import { useState } from "react";

const OwnMessageActions = ({ message, onEdit, onDelete }) => {
    const [editing, setEditing] = useState(false);
    const [content, setContent] = useState(message.content);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    const handleStartEditing = () => {
        setContent(message.content);
        setError("");
        setEditing(true);
    };

    const handleSave = async (event) => {
        event.preventDefault();
        if (!content.trim()) {
            setError("Message cannot be empty.");
            return;
        }

        try {
            setBusy(true);
            setError("");
            await onEdit(message._id, content.trim());
            setEditing(false);
        } catch (saveError) {
            setError(
                saveError.response?.data?.message ||
                "Could not update this message."
            );
        } finally {
            setBusy(false);
        }
    };

    const handleDelete = async () => {
        if (!window.confirm("Delete this message?")) return;

        try {
            setBusy(true);
            setError("");
            await onDelete(message._id);
        } catch (deleteError) {
            setError(
                deleteError.response?.data?.message ||
                "Could not delete this message."
            );
        } finally {
            setBusy(false);
        }
    };

    if (editing) {
        return (
            <form className="message-edit-form" onSubmit={handleSave}>
                <textarea
                    aria-label="Edit message"
                    value={content}
                    onChange={(event) => setContent(event.target.value)}
                    disabled={busy}
                    autoFocus
                />
                <div className="message-edit-actions">
                    <button type="submit" disabled={busy}>
                        {busy ? "Saving..." : "Save"}
                    </button>
                    <button
                        type="button"
                        onClick={() => setEditing(false)}
                        disabled={busy}
                    >
                        Cancel
                    </button>
                </div>
                {error && <p className="message-action-error">{error}</p>}
            </form>
        );
    }

    return (
        <>
            <p>{message.content}</p>
            <div className="message-actions">
                <button
                    type="button"
                    onClick={handleStartEditing}
                    disabled={busy}
                >
                    Edit
                </button>
                <button
                    type="button"
                    className="is-danger"
                    onClick={handleDelete}
                    disabled={busy}
                >
                    Delete
                </button>
                {error && <p className="message-action-error">{error}</p>}
            </div>
        </>
    );
};

export default OwnMessageActions;
