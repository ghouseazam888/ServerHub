
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const ProtectedRoute = ({ systemAdminOnly = false }) => {
    const { user, isAuthenticated, loading } = useAuth();

    if (loading) {
        return <h2>Checking authentication...</h2>;
    }

    if (!isAuthenticated) {
        return <Navigate to="/login" replace />;
    }

    if (systemAdminOnly && !user?.isSystemAdmin) {
        return <Navigate to="/dashboard" replace />;
    }

    if (!systemAdminOnly && user?.isSystemAdmin) {
        return <Navigate to="/system-admin" replace />;
    }

    return <Outlet />;
};

export default ProtectedRoute;
