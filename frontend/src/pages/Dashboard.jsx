
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import useAuth from "../hooks/useAuth";

import RoleManagement from "../components/roles/RoleManagement";
import JoinServer from "../components/invitations/JoinServer";
import InvitationManagement from "../components/invitations/InvitationManagement";

import Sidebar from "../components/dashboard/Sidebar";
import TopHeader from "../components/dashboard/TopHeader";
import DashboardStats from "../components/dashboard/DashboardStats";
import ServerList from "../components/dashboard/ServerList";
import CreateServerForm from "../components/dashboard/CreateServerForm";
import ServerDetails from "../components/dashboard/ServerDetails";

import NotificationPanel from "../components/notifications/NotificationPanel";
import ChannelList from "../components/dashboard/ChannelList";
import CreateChannelForm from "../components/channels/CreateChannelForm";
import ChannelChat from "../components/channels/ChannelChat";
import VoiceChannel from "../components/channels/VoiceChannel";
import UserSettings from "../components/settings/UserSettings";
import DirectMessagesPanel from "../components/messages/DirectMessagesPanel";
import ServerMembers from "../components/members/ServerMembers";
import UserProfile from "../components/profile/UserProfile";
import SystemAdministrator from "../components/admin/SystemAdministrator";

import socket from "../socket/socket";

import { getNotifications } from "../services/notificationService";

import {
    getUserServers,
    createServer
} from "../services/serverService";

import {
    getAllChannels,
    createChannel,
    updateChannel,
    deleteChannel
} from "../services/channelService";

const Dashboard = () => {

    const { user, logout } = useAuth();
    const navigate = useNavigate();

    // UNREAD NOTIFICATION COUNT
    const [unreadCount, setUnreadCount] = useState(0);

    // Server states
    const [servers, setServers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // Navigation state
    const [activeMenu, setActiveMenu] = useState("Dashboard");

    // Create server states
    const [serverName, setServerName] = useState("");
    const [serverDescription, setServerDescription] = useState("");
    const [creating, setCreating] = useState(false);
    const [createError, setCreateError] = useState("");

    // Selected server state
    const [selectedServer, setSelectedServer] = useState(null);
    const [showServerSettings, setShowServerSettings] = useState(false);

    // Channel states
    const [channels, setChannels] = useState([]);
    const [channelLoading, setChannelLoading] = useState(false);
    const [channelError, setChannelError] = useState("");
    const [selectedChannel, setSelectedChannel] = useState(null);

    // Create channel states
    const [creatingChannel, setCreatingChannel] = useState(false);
    const [createChannelError, setCreateChannelError] = useState("");

    // Member server selection
    const [selectedMemberServerId, setSelectedMemberServerId] = useState("");

    const selectedChannelsServer =
        servers.find((item) =>
            (item.server?._id || item._id) === selectedMemberServerId
        ) || servers[0];
    const selectedChannelsServerDetails =
        selectedChannelsServer?.server || selectedChannelsServer;
    const channelServerId =
        selectedServer?._id ||
        (activeMenu === "Channels"
            ? selectedChannelsServerDetails?._id
            : null);

    // LOAD UNREAD NOTIFICATION COUNT
    useEffect(() => {

        const fetchUnreadCount = async () => {
            try {
                const response = await getNotifications();

                const unread = (response.notifications || []).filter(
                    (notification) => !notification.isRead
                ).length;

                setUnreadCount(unread);

            } catch (error) {
                console.error("Failed to load unread notifications:", error);
            }
        };

        const handleNewNotification = (notification) => {

            if (notification.isRead) return;

            setUnreadCount((previous) => previous + 1);
        };

        fetchUnreadCount();

        socket.on("notification_received", handleNewNotification);

        if (!socket.connected) {
            socket.connect();
        }

        return () => {
            socket.off("notification_received", handleNewNotification);
        };

    }, []);

    // Fetch servers
    const fetchServers = async () => {
        try {
            const response = await getUserServers();

            setServers(response.servers || []);
            setError("");

        } catch (error) {
            setError(
                error.response?.data?.message ||
                "Failed to load servers"
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchServers();
    }, []);

    // Fetch channels for the selected server or the Channels menu selection
    useEffect(() => {
        if (!channelServerId) {
            setChannels([]);
            setChannelError("");
            setSelectedChannel(null);
            setChannelLoading(false);
            return;
        }

        let active = true;

        const fetchChannels = async () => {
            try {
                setChannelLoading(true);
                setChannelError("");
                setChannels([]);
                setSelectedChannel(null);

                const response = await getAllChannels(channelServerId);

                if (active) {
                    setChannels(response.channels || []);
                }

            } catch (error) {
                if (active) {
                    setChannelError(
                        error.response?.data?.message ||
                        "Failed to load channels"
                    );
                }
            } finally {
                if (active) {
                    setChannelLoading(false);
                }
            }
        };

        fetchChannels();

        return () => {
            active = false;
        };
    }, [channelServerId]);

    // Logout
    const handleLogout = async () => {
        try {
            await logout();
            navigate("/login");
        } catch (error) {
            console.error("Logout failed:", error);
        }
    };

    // Sidebar navigation
    const handleMenuChange = (menu) => {
        setActiveMenu(menu);
        setSelectedServer(null);
        setShowServerSettings(false);
        setCreateError("");
        setCreateChannelError("");
    };

    // Create server
    const handleCreateServer = async (event) => {
        event.preventDefault();

        setCreateError("");

        if (!serverName.trim()) {
            setCreateError("Please enter a server name");
            return;
        }

        try {
            setCreating(true);

            await createServer({
                name: serverName.trim(),
                description: serverDescription.trim()
            });

            await fetchServers();

            setServerName("");
            setServerDescription("");

            setActiveMenu("My Servers");

        } catch (error) {
            setCreateError(
                error.response?.data?.message ||
                "Failed to create server"
            );
        } finally {
            setCreating(false);
        }
    };

    // Handle server selection
    const handleServerClick = (server) => {
        setSelectedServer(server);
        setSelectedChannel(null);
        setShowServerSettings(false);
    };

    // Handle channel selection
    const handleChannelClick = (channel) => {
        setSelectedChannel(channel);
    };

    // Create channel
    const handleCreateChannel = async (channelData) => {

        if (!selectedServer) {
            return false;
        }

        try {
            setCreatingChannel(true);
            setCreateChannelError("");

            await createChannel(selectedServer._id, channelData);

            const response = await getAllChannels(selectedServer._id);

            setChannels(response.channels || []);

            return true;

        } catch (error) {
            setCreateChannelError(
                error.response?.data?.message ||
                "Failed to create channel"
            );

            return false;

        } finally {
            setCreatingChannel(false);
        }
    };

    // Edit channel
    const handleEditChannel = async (channel, updates) => {
        const response = await updateChannel(channel._id, {
            name: updates.name.trim(),
            description: updates.description.trim()
        });

        const updatedChannel = response.channel;

        setChannels((previousChannels) =>
            previousChannels.map((item) =>
                item._id === channel._id
                    ? updatedChannel
                    : item
            )
        );

        if (selectedChannel?._id === channel._id) {
            setSelectedChannel(updatedChannel);
        }
    };

    // Delete channel
    const handleDeleteChannel = async (channel) => {
        await deleteChannel(channel._id);

        setChannels((previousChannels) =>
            previousChannels.filter(
                (item) => item._id !== channel._id
            )
        );

        if (selectedChannel?._id === channel._id) {
            setSelectedChannel(null);
        }
    };

    // MAIN CONTENT
    const renderContent = () => {

        if (activeMenu === "System Administrator") {
            return user?.isSystemAdmin
                ? <SystemAdministrator currentUser={user} />
                : (
                    <div className="empty-servers">
                        <h3>Administrator access required</h3>
                        <p>This page is available only to platform administrators.</p>
                    </div>
                );
        }

        // Notifications
        if (activeMenu === "Notifications") {
            return (
                <NotificationPanel
                    onUnreadCountChange={setUnreadCount}
                />
            );
        }

        // Join Server
        if (activeMenu === "Join Server") {
            return (
                <JoinServer
                    onJoined={async () => {
                        await fetchServers();
                        setActiveMenu("My Servers");
                    }}
                />
            );
        }

        // Role Management
        if (activeMenu === "Roles & Permissions") {

            if (servers.length === 0) {
                return (
                    <div className="empty-servers">
                        <h3>No servers found</h3>
                        <p>Create or join a server to manage roles.</p>
                    </div>
                );
            }

            const selectedRoleServer =
                servers.find((item) =>
                    (item.server?._id || item._id) === selectedMemberServerId
                ) || servers[0];

            const serverDetails =
                selectedRoleServer.server || selectedRoleServer;

            return (
                <div>
                    <div className="member-server-selector">
                        <label>Select Server</label>

                        <select
                            value={serverDetails._id}
                            onChange={(event) =>
                                setSelectedMemberServerId(event.target.value)
                            }
                        >
                            {servers.map((item) => {
                                const server = item.server || item;

                                return (
                                    <option key={server._id} value={server._id}>
                                        {server.name}
                                    </option>
                                );
                            })}
                        </select>
                    </div>

                    <RoleManagement serverId={serverDetails._id} />
                </div>
            );
        }

        // Server details and channels
        if (selectedServer) {
            const selectedMembership = servers.find(
                (item) =>
                    (item.server?._id || item._id) === selectedServer._id
            );
            const permissions = selectedMembership?.permissions || {};
            const canDeleteServer = selectedMembership?.role === "owner";

            return (
                <>
                    <section className="servers-section">
                        <div className="server-channel-heading">
                            <h2>{selectedServer.name} Channels</h2>
                            <button
                                type="button"
                                className="server-settings-toggle"
                                aria-expanded={showServerSettings}
                                onClick={() =>
                                    setShowServerSettings((visible) => !visible)
                                }
                            >
                                {showServerSettings ? "Hide Settings" : "Server Settings"}
                            </button>
                        </div>

                        {showServerSettings && (
                            <ServerDetails
                                server={selectedServer}
                                canEdit={Boolean(permissions.manageServer)}
                                canDelete={canDeleteServer}
                                backLabel="Back to channels"
                                onBack={() => setShowServerSettings(false)}
                                onDeleted={async () => {
                                    setSelectedServer(null);
                                    setSelectedChannel(null);
                                    setShowServerSettings(false);
                                    await fetchServers();
                                }}
                            />
                        )}

                        {showServerSettings && permissions.manageRoles && (
                            <RoleManagement serverId={selectedServer._id} />
                        )}

                        <ChannelList
                            channels={channels}
                            loading={channelLoading}
                            error={channelError}
                            onChannelClick={handleChannelClick}
                            onEditChannel={handleEditChannel}
                            onDeleteChannel={handleDeleteChannel}
                            selectedChannelId={selectedChannel?._id}
                            canEditChannels={Boolean(permissions.manageChannels)}
                            canDeleteChannels={Boolean(permissions.deleteChannels)}
                        />

                        {selectedChannel && (
                            selectedChannel.type === "voice" ? (
                                <VoiceChannel
                                    channel={selectedChannel}
                                    user={user}
                                />
                            ) : (
                                <ChannelChat
                                    channel={selectedChannel}
                                    user={user}
                                    canManageMessages={Boolean(permissions.manageMessages)}
                                    canSendMessages={Boolean(permissions.sendMessages)}
                                />
                            )
                        )}

                        {permissions.createChannels && (
                            <CreateChannelForm
                                serverId={selectedServer._id}
                                onSubmit={handleCreateChannel}
                                creating={creatingChannel}
                                error={createChannelError}
                            />
                        )}

                    </section>
                </>
            );
        }

        // Direct Messages
        if (activeMenu === "Direct Messages") {
            return <DirectMessagesPanel currentUser={user} />;
        }

        // Channels
        if (activeMenu === "Channels") {

            if (servers.length === 0) {
                return (
                    <div className="empty-servers">
                        <h3>No servers found</h3>
                        <p>Create or join a server to view channels.</p>
                    </div>
                );
            }

            const selectedChannelServer =
                servers.find((item) =>
                    (item.server?._id || item._id) === selectedMemberServerId
                ) || servers[0];

            const serverDetails =
                selectedChannelServer.server || selectedChannelServer;
            const permissions = selectedChannelServer.permissions || {};

            return (
                <div>
                    <div className="member-server-selector">
                        <label>Select Server</label>

                        <select
                            value={serverDetails._id}
                            onChange={(event) =>
                                setSelectedMemberServerId(event.target.value)
                            }
                        >
                            {servers.map((item) => {
                                const server = item.server || item;

                                return (
                                    <option key={server._id} value={server._id}>
                                        {server.name}
                                    </option>
                                );
                            })}
                        </select>
                    </div>

                    <section className="servers-section">

                        <h2>Channels</h2>

                        {permissions.createChannels && <CreateChannelForm
                            serverId={serverDetails._id}
                            onSubmit={async (channelData) => {
                                try {
                                    setCreatingChannel(true);
                                    setCreateChannelError("");

                                    await createChannel(
                                        serverDetails._id,
                                        channelData
                                    );

                                    const response = await getAllChannels(
                                        serverDetails._id
                                    );

                                    setChannels(response.channels || []);

                                    return true;

                                } catch (error) {
                                    setCreateChannelError(
                                        error.response?.data?.message ||
                                        "Failed to create channel"
                                    );

                                    return false;

                                } finally {
                                    setCreatingChannel(false);
                                }
                            }}
                            creating={creatingChannel}
                            error={createChannelError}
                        />}

                        <ChannelList
                            channels={channels}
                            loading={channelLoading}
                            error={channelError}
                            onChannelClick={(channel) => {
                                setSelectedChannel(channel);
                                setSelectedServer(serverDetails);
                                setShowServerSettings(false);
                            }}
                            onEditChannel={handleEditChannel}
                            onDeleteChannel={handleDeleteChannel}
                            selectedChannelId={selectedChannel?._id}
                            canEditChannels={Boolean(permissions.manageChannels)}
                            canDeleteChannels={Boolean(permissions.deleteChannels)}
                        />

                        {selectedChannel && (
                            selectedChannel.type === "voice" ? (
                                <VoiceChannel
                                    channel={selectedChannel}
                                    user={user}
                                />
                            ) : (
                                <ChannelChat
                                    channel={selectedChannel}
                                    user={user}
                                    canManageMessages={Boolean(permissions.manageMessages)}
                                    canSendMessages={Boolean(permissions.sendMessages)}
                                />
                            )
                        )}

                    </section>
                </div>
            );
        }

        // Server Members
        if (activeMenu === "Members") {

            if (servers.length === 0) {
                return (
                    <div className="empty-servers">
                        <h3>No servers found</h3>
                        <p>Create or join a server to view its members.</p>
                    </div>
                );
            }

            const selectedMemberServer =
                servers.find((item) =>
                    (item.server?._id || item._id) === selectedMemberServerId
                ) || servers[0];

            const serverDetails =
                selectedMemberServer.server || selectedMemberServer;

            return (
                <div>
                    <div className="member-server-selector">
                        <label>Select Server</label>

                        <select
                            value={serverDetails._id}
                            onChange={(event) =>
                                setSelectedMemberServerId(event.target.value)
                            }
                        >
                            {servers.map((item) => {
                                const server = item.server || item;

                                return (
                                    <option key={server._id} value={server._id}>
                                        {server.name}
                                    </option>
                                );
                            })}
                        </select>
                    </div>

                    <ServerMembers
                        serverId={serverDetails._id}
                        currentUser={user}
                    />
                </div>
            );
        }

        // Invitation Management
        if (activeMenu === "Invitations") {

            if (servers.length === 0) {
                return (
                    <div className="empty-servers">
                        <h3>No servers found</h3>
                        <p>Create or join a server before managing invitations.</p>
                    </div>
                );
            }

            const selectedInviteServer =
                servers.find((item) =>
                    (item.server?._id || item._id) === selectedMemberServerId
                ) || servers[0];

            const serverDetails =
                selectedInviteServer.server || selectedInviteServer;

            return (
                <div>
                    <div className="member-server-selector">
                        <label>Select Server</label>

                        <select
                            value={serverDetails._id}
                            onChange={(event) =>
                                setSelectedMemberServerId(event.target.value)
                            }
                        >
                            {servers.map((item) => {
                                const server = item.server || item;

                                return (
                                    <option key={server._id} value={server._id}>
                                        {server.name}
                                    </option>
                                );
                            })}
                        </select>
                    </div>

                    <InvitationManagement
                        serverId={serverDetails._id}
                        canManageInvites={Boolean(
                            selectedInviteServer.permissions?.createInvites
                        )}
                    />
                </div>
            );
        }

        // User Profile
        if (activeMenu === "My Profile") {
            return <UserProfile />;
        }

        // User Settings
        if (activeMenu === "User Settings") {
            return <UserSettings />;
        }

        // Create server
        if (activeMenu === "Create Server") {
            return (
                <CreateServerForm
                    serverName={serverName}
                    setServerName={setServerName}
                    serverDescription={serverDescription}
                    setServerDescription={setServerDescription}
                    creating={creating}
                    createError={createError}
                    onSubmit={handleCreateServer}
                />
            );
        }

        // Dashboard and My Servers
       
// Dashboard and My Servers
if (
    activeMenu === "Dashboard" ||
    activeMenu === "My Servers"
) {
    const isDashboard = activeMenu === "Dashboard";

    return (
        <div className={isDashboard ? "dashboard-home" : "servers-page"}>

            {isDashboard && (
                <section className="dashboard-hero">

                    <div className="dashboard-hero-content">
                        <span className="hero-eyebrow">
                            YOUR COMMUNITY WORKSPACE
                        </span>

                        <h1>
                            Welcome back,
                            <span>{user?.name || "User"}!</span>
                        </h1>

                        <p>
                            Connect with your community.
                            Chat, collaborate and build together.
                        </p>

                        <button
                            className="hero-create-button"
                            onClick={() => {
                                setCreateError("");
                                setActiveMenu("Create Server");
                            }}
                        >
                            <span>+</span> Create Your Server
                            <span>→</span>
                        </button>
                    </div>

                    <div className="hero-decoration">
                        <span className="hero-orb"></span>
                        <span className="hero-orb-small"></span>
                    </div>

                </section>
            )}

            {!isDashboard && (
                <div className="content-heading">
                    <div>
                        <h1>My Servers</h1>
                        <p>Manage all your communities in one place.</p>
                    </div>

                    <button
                        className="primary-button"
                        onClick={() => {
                            setCreateError("");
                            setActiveMenu("Create Server");
                        }}
                    >
                        + Create Server
                    </button>
                </div>
            )}

            {isDashboard && (
                <DashboardStats
                    totalServers={servers.length}
                    status={user?.status}
                />
            )}

            <section className="servers-section">

                <div className="dashboard-section-heading">
                    <div>
                        <h2>
                            {isDashboard ? "Your Communities" : "Your Servers"}
                        </h2>
                        <p>
                            {isDashboard
                                ? "Explore and manage your servers."
                                : "All your joined communities."}
                        </p>
                    </div>
                </div>

                <ServerList
                    servers={servers}
                    loading={loading}
                    error={error}
                    onServerClick={handleServerClick}
                />

            </section>

        </div>
    );
}


        return (
            <div className="coming-soon">
                <h1>{activeMenu}</h1>
                <p>
                    This feature will be connected to your backend
                    in the upcoming integration steps.
                </p>
                <span>Coming Soon</span>
            </div>
        );
    };

    const isSystemAdminPage =
        user?.isSystemAdmin && activeMenu === "System Administrator";

    return (
        <div className={`dashboard-layout${isSystemAdminPage ? " system-admin-only" : ""}`}>

            {!isSystemAdminPage && (
                <Sidebar
                    user={user}
                    activeMenu={activeMenu}
                    setActiveMenu={handleMenuChange}
                    onLogout={handleLogout}
                />
            )}

            <main className="dashboard-main">

                <TopHeader
                    user={user}
                    unreadCount={unreadCount}
                    onNotificationClick={() => setActiveMenu("Notifications")}
                />

                <div className="dashboard-content">
                    {renderContent()}
                </div>

            </main>

        </div>
    );
};

export default Dashboard;
