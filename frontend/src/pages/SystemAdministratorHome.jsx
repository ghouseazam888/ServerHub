import { useNavigate } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import SystemAdministrator from "../components/admin/SystemAdministrator";

const SystemAdministratorHome = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = async () => {
        try {
            await logout();
        } catch (error) {
            console.error("Logout failed:", error);
        } finally {
            navigate("/login");
        }
    };

    return (
        <div className="system-admin-shell">
            <header className="system-admin-shell-header">
                <div className="system-admin-shell-brand">
                    <span className="system-admin-shell-logo">S</span>
                    <span>SERVERHUB WORKSPACE</span>
                </div>

                <div className="system-admin-shell-account">
                    <strong>{user?.name || "Administrator"}</strong>
                    <button type="button" onClick={handleLogout}>
                        Log out
                    </button>
                </div>
            </header>

            <div className="system-admin-shell-content">
                <SystemAdministrator currentUser={user} />
            </div>
        </div>
    );
};

export default SystemAdministratorHome;
