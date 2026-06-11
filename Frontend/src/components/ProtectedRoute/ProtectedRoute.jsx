import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

/**
 * ProtectedRoute — guards routes that require authentication.
 *
 * Props:
 * - children: The component to render if authorized
 * - roles: Optional array of allowed roles (e.g., ['admin', 'faculty'])
 */
const ProtectedRoute = ({ children, roles }) => {
    const { user, isAuthenticated, loading } = useAuth();
    const location = useLocation();

    // Show nothing while checking auth state
    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-surface-950">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-500"></div>
            </div>
        );
    }

    // Not logged in → redirect to login
    if (!isAuthenticated) {
        return <Navigate to="/login" state={{ from: location }} replace />;
    }

    // Logged in but role not allowed → redirect to appropriate dashboard
    if (roles && !roles.includes(user.role)) {
        const dashboardMap = {
            admin: "/admin/dashboard",
            faculty: "/faculty/dashboard",
            student: "/student/dashboard",
        };
        return <Navigate to={dashboardMap[user.role] || "/"} replace />;
    }

    return children;
};

export default ProtectedRoute;
