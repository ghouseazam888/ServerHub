
import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";

import {
    validateInvite,
    joinServerWithInvite
} from "../../services/inviteService";

const JoinServer = ({ onJoined }) => {
    const { code } = useParams();
    const navigate = useNavigate();

    const [inviteCode, setInviteCode] = useState(code || "");
    const [server, setServer] = useState(null);

    const [loading, setLoading] = useState(false);
    const [joining, setJoining] = useState(false);

    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    useEffect(() => {
        if (!message) return undefined;

        const timeout = setTimeout(() => {
            setMessage("");
        }, 3000);

        return () => clearTimeout(timeout);
    }, [message]);

    // Extract invitation code from a full URL or plain code
    const extractInviteCode = (value) => {
        const trimmedValue = value.trim();

        if (trimmedValue.includes("/join/")) {
            try {
                const url = new URL(trimmedValue);
                return url.pathname.split("/join/")[1]?.split("/")[0] || "";
            } catch {
                return "";
            }
        }

        return trimmedValue;
    };

    // Validate invitation
    const handleValidate = async (event, value = inviteCode) => {
        if (event) {
            event.preventDefault();
        }

        const extractedCode = extractInviteCode(value);

        if (!extractedCode) {
            setError("Please enter a valid invitation code or link.");
            return;
        }

        try {
            setLoading(true);
            setError("");
            setMessage("");
            setServer(null);

            const response = await validateInvite(extractedCode);

            setInviteCode(extractedCode);
            setServer(response.server);
            setMessage("Invitation is valid. You can join this server.");

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Invalid or expired invitation code."
            );
        } finally {
            setLoading(false);
        }
    };

    // Automatically validate invitation link
    useEffect(() => {
        if (code) {
            setInviteCode(code);
            handleValidate(null, code);
        }
    }, [code]);

    // Join server
    const handleJoin = async () => {
        try {
            setJoining(true);
            setError("");
            setMessage("");

            const extractedCode = extractInviteCode(inviteCode);

            const response = await joinServerWithInvite(extractedCode);

            setMessage(
                response.message || "Successfully joined the server!"
            );

            setServer(null);
            setInviteCode("");

            if (onJoined) {
                await onJoined();
            } else {
                navigate("/dashboard");
            }

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to join server."
            );
        } finally {
            setJoining(false);
        }
    };

    return (
        <div className="join-server-page">

            <div className="content-heading">
                <div>
                    <h2>Join a Server</h2>
                    <p>
                        Enter an invitation code to join an existing community.
                    </p>
                </div>
            </div>

            {error && (
                <p className="dashboard-error">{error}</p>
            )}

            {message && (
                <p className="invitation-success" role="status" aria-live="polite">
                    {message}
                </p>
            )}

            <form
                className="join-server-form"
                onSubmit={handleValidate}
            >
                <label>Invitation Code</label>

                <input
                    type="text"
                    placeholder="Paste invitation code or full link"
                    value={inviteCode}
                    onChange={(event) => {
                        setInviteCode(event.target.value);
                        setServer(null);
                        setError("");
                        setMessage("");
                    }}
                    required
                />

                <button type="submit" disabled={loading}>
                    {loading ? "Validating..." : "Validate Invitation"}
                </button>
            </form>

            {server && (
                <div className="join-server-card">

                    <h3>{server.name}</h3>

                    <p>
                        {server.description || "No description available."}
                    </p>

                    <button
                        type="button"
                        onClick={handleJoin}
                        disabled={joining}
                    >
                        {joining ? "Joining..." : "Join Server"}
                    </button>

                </div>
            )}

        </div>
    );
};

export default JoinServer;
