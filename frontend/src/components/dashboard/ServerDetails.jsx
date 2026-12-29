
import { useEffect, useState } from "react";

import {
    updateServer,
    deleteServer
} from "../../services/serverService";

const ServerDetails = ({
    server,
    canEdit = false,
    canDelete,
    onBack,
    onDeleted,
    backLabel = "Back to My Servers"
}) => {
    const [isEditing, setIsEditing] = useState(false);
    const [name, setName] = useState(server.name || "");
    const [description, setDescription] = useState(
        server.description || ""
    );
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    useEffect(() => {
        setName(server.name || "");
        setDescription(server.description || "");
    }, [server]);

    // Save server changes
    const handleUpdate = async (e) => {
        e.preventDefault();

        try {
            setLoading(true);
            setError("");
            setSuccess("");

            await updateServer(server._id, {
                name,
                description
            });

            setSuccess("Server updated successfully!");
            setIsEditing(false);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to update server."
            );
        } finally {
            setLoading(false);
        }
    };

    // Delete server
    const handleDelete = async () => {
        const confirmed = window.confirm(
            "Are you sure you want to delete this server? This action cannot be undone."
        );

        if (!confirmed) return;

        try {
            setLoading(true);
            setError("");

            await deleteServer(server._id);

            await onDeleted();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to delete server."
            );
        } finally {
            setLoading(false);
        }
    };

    // Cancel editing
    const handleCancel = () => {
        setName(server.name || "");
        setDescription(server.description || "");
        setIsEditing(false);
        setError("");
    };

    return (
        <div className="server-details-page">

            <button
                className="btn btn-secondary"
                onClick={onBack}
            >
                ← {backLabel}
            </button>

            <div className="content-heading">
                <div>
                    <h1>Server Settings</h1>
                    <p>Manage your server information.</p>
                </div>
            </div>

            {error && (
                <p className="dashboard-error">{error}</p>
            )}

            {success && (
                <p className="server-settings-success">
                    {success}
                </p>
            )}

            <div className="card server-details-card">

                <h2>{server.name}</h2>

                <p>
                    {server.description ||
                        "No description available"}
                </p>

                <hr />

                <h3>Server Information</h3>

                {!isEditing ? (
                    <>
                        <div className="detail-item">
                            <strong>Server Name</strong>
                            <span>{server.name}</span>
                        </div>

                        <div className="detail-item">
                            <strong>Description</strong>
                            <span>
                                {server.description ||
                                    "No description available"}
                            </span>
                        </div>

                        <div className="detail-item">
                            <strong>Server ID</strong>
                            <span>{server._id}</span>
                        </div>

                        <div className="detail-item">
                            <strong>Created At</strong>
                            <span>
                                {server.createdAt
                                    ? new Date(
                                        server.createdAt
                                    ).toLocaleDateString()
                                    : "Not available"}
                            </span>
                        </div>

                        <div className="server-settings-actions">
                            {canEdit && (
                                <button
                                    className="btn btn-primary"
                                    onClick={() => setIsEditing(true)}
                                >
                                    Edit Server
                                </button>
                            )}

                            {canDelete && (
                                <button
                                    className="delete-server-button"
                                    onClick={handleDelete}
                                    disabled={loading}
                                >
                                    Delete Server
                                </button>
                            )}
                        </div>
                    </>
                ) : (
                    <form onSubmit={handleUpdate}>
                        <div className="form-group">
                            <label>Server Name</label>
                            <input
                                type="text"
                                value={name}
                                onChange={(e) =>
                                    setName(e.target.value)
                                }
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label>Description</label>
                            <textarea
                                value={description}
                                onChange={(e) =>
                                    setDescription(e.target.value)
                                }
                                rows="4"
                            />
                        </div>

                        <div className="server-settings-actions">
                            <button
                                type="submit"
                                className="btn btn-primary"
                                disabled={loading}
                            >
                                {loading ? "Saving..." : "Save Changes"}
                            </button>

                            <button
                                type="button"
                                className="btn btn-secondary"
                                onClick={handleCancel}
                            >
                                Cancel
                            </button>
                        </div>
                    </form>
                )}

            </div>
        </div>
    );
};

export default ServerDetails;
