import { useState } from "react";
import { submitReport } from "../../services/reportService";

const ReportButton = ({ targetType, targetId, onClick }) => {
    const [open, setOpen] = useState(false);
    const [reason, setReason] = useState("");
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    const stopClick = (event) => {
        event.stopPropagation();
        onClick?.(event);
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        event.stopPropagation();

        try {
            setBusy(true);
            setError("");
            const response = await submitReport({
                targetType,
                targetId,
                reason
            });
            setMessage(response.message || "Report submitted.");
            setReason("");
            setOpen(false);
        } catch (submitError) {
            setError(
                submitError.response?.data?.message ||
                "Unable to submit report."
            );
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="report-control" onClick={(event) => event.stopPropagation()}>
            {!open ? (
                <button
                    type="button"
                    className="report-trigger"
                    onClick={(event) => {
                        stopClick(event);
                        setMessage("");
                        setError("");
                        setOpen(true);
                    }}
                >
                    Report
                </button>
            ) : (
                <form className="report-form" onSubmit={handleSubmit}>
                    <label>
                        Why are you reporting this?
                        <textarea
                            autoFocus
                            value={reason}
                            onChange={(event) => setReason(event.target.value)}
                            minLength={5}
                            maxLength={1000}
                            rows={2}
                            required
                        />
                    </label>
                    {error && <span className="report-error">{error}</span>}
                    <div className="report-form-actions">
                        <button
                            type="submit"
                            className="report-submit"
                            disabled={busy || reason.trim().length < 5}
                        >
                            {busy ? "Sending..." : "Submit"}
                        </button>
                        <button
                            type="button"
                            className="report-cancel"
                            disabled={busy}
                            onClick={(event) => {
                                stopClick(event);
                                setOpen(false);
                                setError("");
                            }}
                        >
                            Cancel
                        </button>
                    </div>
                </form>
            )}
            {message && <span className="report-success" role="status">{message}</span>}
        </div>
    );
};

export default ReportButton;
