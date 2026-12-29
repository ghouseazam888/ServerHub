import { useNavigate } from "react-router-dom";
import useAuth from "../hooks/useAuth";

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
        <main className="system-admin-home">
            <header className="system-admin-home-header">
                <span className="system-admin-home-logo">S</span>
                <span>ServerHub</span>
            </header>

            <section className="system-admin-home-card">
                <p className="system-admin-home-label">System Administrator</p>
                <h1>{user?.name || "Administrator"}</h1>
                {user?.email && <p className="system-admin-home-email">{user.email}</p>}
                <button type="button" onClick={handleLogout}>
                    Log out
                </button>
            </section>
        </main>
    );
};

export default SystemAdministratorHome;
