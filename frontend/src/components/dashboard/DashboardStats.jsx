
const DashboardStats = ({ totalServers, status }) => {
    return (
        <div className="dashboard-stats">

            <div className="stat-card">
                <span>Total Servers</span>
                <h2>{totalServers}</h2>
            </div>

            <div className="stat-card">
                <span>Account Status</span>
                <h2>{status || "Available"}</h2>
            </div>

        </div>
    );
};

export default DashboardStats;
