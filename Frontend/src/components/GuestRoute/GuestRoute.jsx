import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

/**
 * GuestRoute — only accessible when NOT logged in.
 * If the user is already authenticated, redirect to their dashboard or previous location.
 */
const GuestRoute = ({ children }) => {
    const { user, isAuthenticated, loading } = useAuth();
    const location = useLocation();

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-surface-950">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-500"></div>
            </div>
        );
    }

    if (isAuthenticated && user) {
        const dashboardMap = {
            admin: "/admin/dashboard",
            faculty: "/faculty/dashboard",
            student: "/student/dashboard",
        };
        const redirectPath = location.state?.from || dashboardMap[user.role] || "/";
        return <Navigate to={redirectPath} replace />;
    }

    return children;
};

export default GuestRoute;
