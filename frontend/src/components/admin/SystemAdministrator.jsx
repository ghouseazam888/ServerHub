import { useEffect, useState } from "react";
import {
    getSystemOverview,
    getSystemReports,
    getSystemSettings,
    getSystemUsers,
    updateSystemReport,
    updateSystemSettings,
    updateSystemUserStatus
} from "../../services/systemAdminService";

const tabs = ["Overview", "Users", "Reports", "Settings"];

const formatDate = (value) =>
    value
        ? new Date(value).toLocaleString([], {
            dateStyle: "medium",
            timeStyle: "short"
        })
        : "Not available";

const getReportTargetLabel = (report) => {
    const target = report.targetId;

    if (!target) return "Target no longer exists";
    if (report.targetType === "user") {
        return `${target.name || target.username || "User"} (${target.email || "account"})`;
    }
    if (report.targetType === "message") {
        return target.content || "Message";
    }
    if (report.targetType === "channel") {
        return `${target.name || "Channel"} (${target.type || "channel"})`;
    }
    return target.name || "Server";
};

const SystemAdministrator = ({ currentUser }) => {
    const [activeTab, setActiveTab] = useState("Overview");
    const [overview, setOverview] = useState(null);
    const [users, setUsers] = useState([]);
    const [userTotal, setUserTotal] = useState(0);
    const [userPage, setUserPage] = useState(1);
    const [search, setSearch] = useState("");
    const [reports, setReports] = useState([]);
    const [reportFilter, setReportFilter] = useState("open");
    const [reviewNotes, setReviewNotes] = useState({});
    const [settings, setSettings] = useState(null);
    const [savedMaintenanceMode, setSavedMaintenanceMode] = useState(false);
    const [confirmation, setConfirmation] = useState(null);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [busyUserId, setBusyUserId] = useState("");
    const [busyReportId, setBusyReportId] = useState("");
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    useEffect(() => {
        let active = true;

        const loadTab = async () => {
            setLoading(true);
            setError("");
            setNotice("");

            try {
                if (activeTab === "Overview") {
                    const response = await getSystemOverview();
                    if (active) setOverview(response.overview);
                } else if (activeTab === "Users") {
                    const response = await getSystemUsers(search, userPage);
                    if (active) {
                        setUsers(response.users || []);
                        setUserTotal(response.total || 0);
                    }
                } else if (activeTab === "Reports") {
                    const response = await getSystemReports(reportFilter);
                    if (active) setReports(response.reports || []);
                } else if (activeTab === "Settings") {
                    const response = await getSystemSettings();
                    if (active) {
                        setSettings(response.settings);
                        setSavedMaintenanceMode(response.settings.maintenanceMode);
                    }
                }
            } catch (loadError) {
                if (active) {
                    setError(
                        loadError.response?.data?.message ||
                        "Could not load system administrator data."
                    );
                }
            } finally {
                if (active) setLoading(false);
            }
        };

        loadTab();

        return () => {
            active = false;
        };
    }, [activeTab, search, userPage, reportFilter]);

    const updateUserStatus = async (user) => {
        try {
            setBusyUserId(user._id);
            setError("");
            const response = await updateSystemUserStatus(user._id, !user.isActive);
            setUsers((previous) =>
                previous.map((item) =>
                    item._id === user._id ? response.user : item
                )
            );
            setNotice(response.message);
        } catch (updateError) {
            setError(
                updateError.response?.data?.message ||
                "Could not update this account."
            );
        } finally {
            setBusyUserId("");
        }
    };

    const handleUserStatus = async (user) => {
        if (user.isActive) {
            setConfirmation({ type: "disable-user", user });
            return;
        }

        await updateUserStatus(user);
    };

    const handleReportReview = async (report, status) => {
        try {
            setBusyReportId(report._id);
            setError("");
            const response = await updateSystemReport(
                report._id,
                status,
                reviewNotes[report._id] || ""
            );
            setReports((previous) =>
                previous.map((item) =>
                    item._id === report._id
                        ? {
                            ...item,
                            status: response.report.status,
                            reviewNote: response.report.reviewNote,
                            reviewedBy: response.report.reviewedBy,
                            reviewedAt: response.report.reviewedAt
                        }
                        : item
                )
            );
            setNotice(`Report marked ${status}.`);
        } catch (updateError) {
            setError(
                updateError.response?.data?.message ||
                "Could not update this report."
            );
        } finally {
            setBusyReportId("");
        }
    };

    const persistSettings = async () => {
        if (!settings) return;
        try {
            setSaving(true);
            setError("");
            const response = await updateSystemSettings({
                registrationEnabled: settings.registrationEnabled,
                maintenanceMode: settings.maintenanceMode
            });
            setSettings(response.settings);
            setSavedMaintenanceMode(response.settings.maintenanceMode);
            setNotice("Platform settings saved.");
        } catch (saveError) {
            setError(
                saveError.response?.data?.message ||
                "Could not save platform settings."
            );
        } finally {
            setSaving(false);
        }
    };

    const handleSaveSettings = (event) => {
        event.preventDefault();
        if (!settings) return;

        if (settings.maintenanceMode && !savedMaintenanceMode) {
            setConfirmation({ type: "enable-maintenance" });
            return;
        }

        void persistSettings();
    };

    const cancelConfirmation = () => {
        if (confirmation?.type === "enable-maintenance") {
            setSettings((previous) => previous
                ? { ...previous, maintenanceMode: savedMaintenanceMode }
                : previous);
        }
        setConfirmation(null);
    };

    const confirmPendingAction = async () => {
        const pending = confirmation;
        setConfirmation(null);

        if (pending?.type === "disable-user") {
            await updateUserStatus(pending.user);
        } else if (pending?.type === "enable-maintenance") {
            await persistSettings();
        }
    };

    useEffect(() => {
        if (!confirmation) return undefined;

        const handleKeyDown = (event) => {
            if (event.key === "Escape") {
                if (confirmation.type === "enable-maintenance") {
                    setSettings((previous) => previous
                        ? { ...previous, maintenanceMode: savedMaintenanceMode }
                        : previous);
                }
                setConfirmation(null);
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [confirmation, savedMaintenanceMode]);

    const renderOverview = () => {
        if (!overview) return null;

        const stats = [
            ["Registered users", overview.totalUsers],
            ["Active accounts", overview.activeUsers],
            ["Disabled accounts", overview.inactiveUsers],
            ["Servers", overview.totalServers],
            ["Server members", overview.totalMembers],
            ["Channels", overview.totalChannels],
            ["Messages", overview.totalMessages],
            ["Open reports", overview.openReports]
        ];

        return (
            <>
                <div className="system-admin-stats">
                    {stats.map(([label, value]) => (
                        <article className="system-admin-stat" key={label}>
                            <span>{label}</span>
                            <strong>{value ?? 0}</strong>
                        </article>
                    ))}
                </div>

                <div className="system-admin-activity-grid">
                    <section className="system-admin-panel">
                        <h3>Recently created servers</h3>
                        {overview.recentServers?.length ? (
                            overview.recentServers.map((server) => (
                                <div className="system-admin-activity-row" key={server._id}>
                                    <div>
                                        <strong>{server.name}</strong>
                                        <span>Owner: {server.owner?.name || server.owner?.username || "Unknown"}</span>
                                    </div>
                                    <time>{formatDate(server.createdAt)}</time>
                                </div>
                            ))
                        ) : <p className="system-admin-empty">No servers yet.</p>}
                    </section>

                    <section className="system-admin-panel">
                        <h3>Recently created channels</h3>
                        {overview.recentChannels?.length ? (
                            overview.recentChannels.map((channel) => (
                                <div className="system-admin-activity-row" key={channel._id}>
                                    <div>
                                        <strong>{channel.name}</strong>
                                        <span>{channel.type} channel · {channel.server?.name || "Unknown server"}</span>
                                    </div>
                                    <time>{formatDate(channel.createdAt)}</time>
                                </div>
                            ))
                        ) : <p className="system-admin-empty">No channels yet.</p>}
                    </section>

                    <section className="system-admin-panel">
                        <h3>Recent server messages</h3>
                        {overview.recentMessages?.length ? (
                            overview.recentMessages.map((message) => (
                                <div className="system-admin-activity-row" key={message._id}>
                                    <div>
                                        <strong>{message.sender?.name || message.sender?.username || "Member"}</strong>
                                        <span>Posted in #{message.channel?.name || "channel"}</span>
                                    </div>
                                    <time>{formatDate(message.createdAt)}</time>
                                </div>
                            ))
                        ) : <p className="system-admin-empty">No server messages yet.</p>}
                    </section>
                </div>
            </>
        );
    };

    const renderUsers = () => (
        <>
            <div className="system-admin-toolbar">
                <label>
                    Search users
                    <input
                        type="search"
                        value={search}
                        onChange={(event) => {
                            setSearch(event.target.value);
                            setUserPage(1);
                        }}
                        placeholder="Name, username, or email"
                    />
                </label>
                <span>{userTotal} registered users</span>
            </div>

            <div className="system-admin-table-wrap">
                <table className="system-admin-table">
                    <thead>
                        <tr>
                            <th>User</th>
                            <th>Email</th>
                            <th>Status</th>
                            <th>Registered</th>
                            <th>Last active</th>
                            <th>Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        {users.map((user) => (
                            <tr key={user._id}>
                                <td>
                                    <strong>
                                        {user.name}
                                        {user.isSystemAdmin && " · System admin"}
                                    </strong>
                                    <span>@{user.username}</span>
                                </td>
                                <td>{user.email}</td>
                                <td>
                                    <span className={`system-admin-status ${user.isActive ? "is-active" : "is-disabled"}`}>
                                        {user.isActive ? "Active" : "Disabled"}
                                    </span>
                                </td>
                                <td>{formatDate(user.createdAt)}</td>
                                <td>{formatDate(user.lastSeen)}</td>
                                <td>
                                    <button
                                        type="button"
                                        className={`system-admin-action ${user.isActive ? "is-danger" : "is-primary"}`}
                                        disabled={
                                            busyUserId === user._id ||
                                            user._id === currentUser?._id ||
                                            user.isSystemAdmin
                                        }
                                        onClick={() => handleUserStatus(user)}
                                    >
                                        {user._id === currentUser?._id
                                            ? "You"
                                            : user.isSystemAdmin
                                                ? "Protected admin"
                                                : busyUserId === user._id
                                            ? "Saving..."
                                            : user.isActive ? "Disable" : "Reactivate"}
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {!users.length && !loading && (
                    <p className="system-admin-empty">No matching users found.</p>
                )}
            </div>
            <div className="system-admin-pagination">
                <button
                    type="button"
                    disabled={userPage <= 1}
                    onClick={() => setUserPage((page) => page - 1)}
                >
                    Previous
                </button>
                <span>Page {userPage} · Showing up to 50 per page</span>
                <button
                    type="button"
                    disabled={users.length < 50 || userPage * 50 >= userTotal}
                    onClick={() => setUserPage((page) => page + 1)}
                >
                    Next
                </button>
            </div>
        </>
    );

    const renderReports = () => (
        <>
            <div className="system-admin-toolbar">
                <label>
                    Report status
                    <select
                        value={reportFilter}
                        onChange={(event) => setReportFilter(event.target.value)}
                    >
                        <option value="open">Open</option>
                        <option value="reviewed">Reviewed</option>
                        <option value="dismissed">Dismissed</option>
                        <option value="all">All reports</option>
                    </select>
                </label>
                <span>{reports.length} reports shown</span>
            </div>

            {reports.length ? (
                <div className="system-admin-report-list">
                    {reports.map((report) => (
                        <article className="system-admin-report" key={report._id}>
                            <div className="system-admin-report-heading">
                                <div>
                                    <span className="system-admin-report-type">
                                        {report.targetType}
                                    </span>
                                    <h3>{getReportTargetLabel(report)}</h3>
                                </div>
                                <span className={`system-admin-status status-${report.status}`}>
                                    {report.status}
                                </span>
                            </div>
                            <p>{report.reason}</p>
                            <div className="system-admin-report-meta">
                                Reported by {report.reporter?.name || report.reporter?.email || "Unknown"} · {formatDate(report.createdAt)}
                            </div>
                            {report.reviewNote && (
                                <p className="system-admin-review-note">
                                    Review note: {report.reviewNote}
                                </p>
                            )}
                            {report.status === "open" && (
                                <div className="system-admin-report-actions">
                                    <textarea
                                        value={reviewNotes[report._id] || ""}
                                        onChange={(event) =>
                                            setReviewNotes((previous) => ({
                                                ...previous,
                                                [report._id]: event.target.value
                                            }))
                                        }
                                        placeholder="Optional review note"
                                        maxLength={1000}
                                        rows={2}
                                    />
                                    <button
                                        type="button"
                                        className="system-admin-action is-primary"
                                        disabled={busyReportId === report._id}
                                        onClick={() => handleReportReview(report, "reviewed")}
                                    >
                                        Mark reviewed
                                    </button>
                                    <button
                                        type="button"
                                        className="system-admin-action is-danger"
                                        disabled={busyReportId === report._id}
                                        onClick={() => handleReportReview(report, "dismissed")}
                                    >
                                        Dismiss
                                    </button>
                                </div>
                            )}
                        </article>
                    ))}
                </div>
            ) : (
                <p className="system-admin-empty">No reports in this view.</p>
            )}
        </>
    );

    const renderSettings = () => settings && (
        <form className="system-admin-settings" onSubmit={handleSaveSettings}>
            <label className="system-admin-setting">
                <span>
                    <strong>New registrations</strong>
                    <small>Allow new users to create accounts.</small>
                </span>
                <input
                    type="checkbox"
                    checked={settings.registrationEnabled}
                    onChange={(event) =>
                        setSettings((previous) => ({
                            ...previous,
                            registrationEnabled: event.target.checked
                        }))
                    }
                />
            </label>
            <label className="system-admin-setting is-warning">
                <span>
                    <strong>Maintenance mode</strong>
                    <small>Pause normal API and voice access while administrators retain access.</small>
                </span>
                <input
                    type="checkbox"
                    checked={settings.maintenanceMode}
                    onChange={(event) =>
                        setSettings((previous) => ({
                            ...previous,
                            maintenanceMode: event.target.checked
                        }))
                    }
                />
            </label>
            <button
                type="submit"
                className="system-admin-action is-primary"
                disabled={saving}
            >
                {saving ? "Saving..." : "Save platform settings"}
            </button>
        </form>
    );

    const renderActiveTab = () => {
        if (loading && !overview && activeTab === "Overview") {
            return <p className="system-admin-empty">Loading overview...</p>;
        }
        if (activeTab === "Overview") return renderOverview();
        if (activeTab === "Users") return renderUsers();
        if (activeTab === "Reports") return renderReports();
        return renderSettings();
    };

    return (
        <main className="system-admin-page">
            <header className="system-admin-header">
                <div>
                    <p className="system-admin-eyebrow">PLATFORM OPERATIONS</p>
                    <h1>System Administrator</h1>
                    <p>Manage registered users, platform activity, reports, and global settings.</p>
                </div>
                <span className="system-admin-access-badge">Administrator access</span>
            </header>

            <nav className="system-admin-tabs" aria-label="System administrator sections">
                {tabs.map((tab) => (
                    <button
                        type="button"
                        key={tab}
                        className={activeTab === tab ? "is-active" : ""}
                        onClick={() => setActiveTab(tab)}
                    >
                        {tab}
                    </button>
                ))}
            </nav>

            {(error || notice) && (
                <p className={error ? "system-admin-error" : "system-admin-notice"} role="status">
                    {error || notice}
                </p>
            )}

            <section className="system-admin-content">
                {loading && activeTab !== "Overview" && (
                    <p className="system-admin-empty">Loading...</p>
                )}
                {renderActiveTab()}
            </section>

            {confirmation && (
                <div
                    className="system-admin-modal-backdrop"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) {
                            cancelConfirmation();
                        }
                    }}
                >
                    <section
                        className="system-admin-confirm-dialog"
                        role="alertdialog"
                        aria-modal="true"
                        aria-labelledby="system-admin-confirm-title"
                        aria-describedby="system-admin-confirm-description"
                    >
                        <div className={`system-admin-confirm-icon ${
                            confirmation.type === "disable-user"
                                ? "is-danger"
                                : "is-warning"
                        }`} aria-hidden="true">
                            !
                        </div>
                        <h2 id="system-admin-confirm-title">
                            {confirmation.type === "disable-user"
                                ? "Disable this account?"
                                : "Enable maintenance mode?"}
                        </h2>
                        <p id="system-admin-confirm-description">
                            {confirmation.type === "disable-user"
                                ? `${confirmation.user.name}'s account will be disabled and they will be signed out. You can reactivate the account later.`
                                : "Regular users will temporarily lose API and voice access. System administrators will retain access."}
                        </p>
                        <div className="system-admin-confirm-actions">
                            <button
                                type="button"
                                className="system-admin-confirm-cancel"
                                onClick={cancelConfirmation}
                                autoFocus
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                className={`system-admin-confirm-button ${
                                    confirmation.type === "disable-user"
                                        ? "is-danger"
                                        : "is-warning"
                                }`}
                                onClick={confirmPendingAction}
                            >
                                {confirmation.type === "disable-user"
                                    ? "Disable account"
                                    : "Enable maintenance"}
                            </button>
                        </div>
                    </section>
                </div>
            )}
        </main>
    );
};

export default SystemAdministrator;
