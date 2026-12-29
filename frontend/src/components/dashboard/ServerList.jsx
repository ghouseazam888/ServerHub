
import ServerCard from "./ServerCard";

const ServerList = ({
    servers,
    loading,
    error,
    onServerClick
}) => {

    if (loading) {
        return <p>Loading servers...</p>;
    }

    if (error) {
        return (
            <p className="dashboard-error">
                {error}
            </p>
        );
    }

    if (servers.length === 0) {
        return (
            <div className="empty-servers">
                <h3>No servers yet</h3>
                <p>
                    Create a server or join an existing community.
                </p>
            </div>
        );
    }

    return (
        <div className="server-grid">

            {servers.map((item) => (
                <ServerCard
                    key={item.membershipId}
                    server={item.server}
                    role={item.role}
                    onClick={() => onServerClick(item.server)}
                />
            ))}

        </div>
    );
};

export default ServerList;
