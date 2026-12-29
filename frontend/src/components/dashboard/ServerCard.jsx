
import ReportButton from "../reports/ReportButton";

const ServerCard = ({ server, role, onClick }) => {
    return (
        <div
            className="server-card"
            onClick={onClick}
            style={{ cursor: "pointer" }}
        >

            <div className="server-card-icon">
                {server.icon ? (
                    <img
                        src={server.icon}
                        alt={server.name}
                    />
                ) : (
                    server.name?.charAt(0).toUpperCase()
                )}
            </div>

            <div className="server-card-content">

                <h3>{server.name}</h3>

                <p>
                    {server.description ||
                        "No description available"}
                </p>

                <span className="server-role">
                    {role}
                </span>

                <ReportButton targetType="server" targetId={server._id} />

            </div>

        </div>
    );
};

export default ServerCard;
