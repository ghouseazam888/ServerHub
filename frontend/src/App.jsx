
import { Routes, Route, Navigate } from "react-router-dom";

import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import SystemAdministratorHome from "./pages/SystemAdministratorHome";

import JoinServer from "./components/invitations/JoinServer";

import ProtectedRoute from "./components/ProtectedRoute";
import AuthLayout from "./layouts/AuthLayout";

const App = () => {
    return (
        <Routes>

            <Route path="/" element={<Home />} />

            <Route element={<AuthLayout />}>
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
            </Route>

            <Route
                path="/join/:code"
                element={
                    <div className="public-invitation-layout">
                        <JoinServer />
                    </div>
                }
            />

            <Route element={<ProtectedRoute />}>
                <Route path="/dashboard" element={<Dashboard />} />
            </Route>

            <Route element={<ProtectedRoute systemAdminOnly />}>
                <Route
                    path="/system-admin"
                    element={<SystemAdministratorHome />}
                />
            </Route>

            <Route
                path="*"
                element={<Navigate to="/" replace />}
            />

        </Routes>
    );
};

export default App;
