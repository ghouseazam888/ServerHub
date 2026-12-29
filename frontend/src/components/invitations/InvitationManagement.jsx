
import { useCallback, useEffect, useState } from "react";

import {
    createInvite,
    getServerInvites,
    revokeInvite
} from "../../services/inviteService";

const InvitationManagement = ({ serverId, canManageInvites = false }) => {
    const [invites, setInvites] = useState([]);
    const [expiresInHours, setExpiresInHours] = useState(168);
    const [maxUses, setMaxUses] = useState(0);

    const [loading, setLoading] = useState(true);
    const [creating, setCreating] = useState(false);

    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    useEffect(() => {
        if (!message) return undefined;

        const timeout = setTimeout(() => {
            setMessage("");
        }, 3000);

        return () => clearTimeout(timeout);
    }, [message]);

    // Create invitation link
    const getInviteLink = (code) => {
        return `${window.location.origin}/join/${code}`;
    };

    // Fetch invitations
    const fetchInvites = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const response = await getServerInvites(serverId);

            setInvites(response.invites || []);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to load invitations."
            );
        } finally {
            setLoading(false);
        }
    }, [serverId]);

    useEffect(() => {
        if (serverId && canManageInvites) {
            fetchInvites();
        }
    }, [fetchInvites, canManageInvites, serverId]);

    // Create invitation
    const handleCreateInvite = async (e) => {
        e.preventDefault();

        try {
            setCreating(true);
            setError("");
            setMessage("");

            await createInvite(serverId, {
                expiresInHours: Number(expiresInHours),
                maxUses: Number(maxUses)
            });

            setMessage("Invitation created successfully!");

            await fetchInvites();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to create invitation."
            );
        } finally {
            setCreating(false);
        }
    };

    // Copy full invitation link
    const handleCopyCode = async (code) => {
        try {
            const inviteLink = getInviteLink(code);

            await navigator.clipboard.writeText(inviteLink);

            setMessage("Invitation link copied successfully!");
            setError("");
        } catch {
            setError("Unable to copy invitation link.");
        }
    };

    // Revoke invitation
    const handleRevokeInvite = async (inviteId) => {
        try {
            setError("");
            setMessage("");

            await revokeInvite(inviteId);

            setMessage("Invitation revoked successfully!");

            await fetchInvites();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to revoke invitation."
            );
        }
    };

    // Format date
    const formatDate = (date) => {
        if (!date) return "No expiry";

        return new Date(date).toLocaleString();
    };

    if (!serverId) {
        return <p>Please select a server first.</p>;
    }

    if (!canManageInvites) {
        return (
            <p>You need the Create Invites permission to manage invitations for this server.</p>
        );
    }

    return (
        <div className="invitation-management">
            <h2>Invitation Management</h2>

            <p>Create and manage invitation links for your server.</p>

            {error && (
                <div className="error-message">{error}</div>
            )}

            {message && (
                <div className="success-message" role="status" aria-live="polite">
                    {message}
                </div>
            )}

            {/* Create Invitation Form */}
            <form onSubmit={handleCreateInvite}>
                <div>
                    <label>Expires In (Hours)</label>

                    <input
                        type="number"
                        min="1"
                        value={expiresInHours}
                        onChange={(e) =>
                            setExpiresInHours(e.target.value)
                        }
                    />
                </div>

                <div>
                    <label>Maximum Uses</label>

                    <input
                        type="number"
                        min="0"
                        value={maxUses}
                        onChange={(e) =>
                            setMaxUses(e.target.value)
                        }
                    />

                </div>

                <button type="submit" disabled={creating}>
                    {creating ? "Creating..." : "Create Invitation"}
                </button>
            </form>

            {/* Invitation List */}
            <div className="invitation-list">
                <h3>Existing Invitations</h3>

                {loading ? (
                    <p>Loading invitations...</p>
                ) : invites.length === 0 ? (
                    <p>No invitations found.</p>
                ) : (
                    invites.map((invite) => (
                        <div
                            className="invitation-card"
                            key={invite._id}
                        >
                            <p>
                                <strong>Code:</strong> {invite.code}
                            </p>

                            <p>
                                <strong>Expires:</strong>{" "}
                                {formatDate(invite.expiresAt)}
                            </p>

                            <p>
                                <strong>Uses:</strong>{" "}
                                {invite.usedCount || 0} /{" "}
                                {invite.maxUses === 0
                                    ? "Unlimited"
                                    : invite.maxUses}
                            </p>

                            <button
                                type="button"
                                onClick={() =>
                                    handleCopyCode(invite.code)
                                }
                            >
                                Copy Invite Link
                            </button>

                            <button
                                type="button"
                                onClick={() =>
                                    handleRevokeInvite(invite._id)
                                }
                            >
                                Revoke
                            </button>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
};

export default InvitationManagement;
