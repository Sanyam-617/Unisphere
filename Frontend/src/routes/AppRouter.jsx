import { createBrowserRouter } from "react-router-dom";

// Layouts
import MainLayout from "../layouts/MainLayout";
import DashboardLayout from "../layouts/DashboardLayout";

// Route guards
import ProtectedRoute from "../components/ProtectedRoute/ProtectedRoute";
import GuestRoute from "../components/GuestRoute/GuestRoute";

// Pages
import LandingPage from "../pages/LandingPage";
import Login from "../pages/Login";
import Register from "../pages/Register";
import StudentDashboard from "../pages/StudentDashboard";
import FacultyDashboard from "../pages/FacultyDashboard";
import AdminDashboard from "../pages/AdminDashboard";
import Events from "../pages/Events";
import EventDetails from "../pages/EventDetails";
import CreateEvent from "../pages/CreateEvent";
import EditEvent from "../pages/EditEvent";
import FacultyRegistrations from "../pages/FacultyRegistrations";
import Clubs from "../pages/Clubs";
import ClubDetails from "../pages/ClubDetails";
import CreateClub from "../pages/CreateClub";
import ClubMembers from "../pages/ClubMembers";

const router = createBrowserRouter([
    // ─── Public Routes (MainLayout) ─────────────────
    {
        element: <MainLayout />,
        children: [
            {
                path: "/",
                element: <LandingPage />,
            },
            {
                path: "/login",
                element: (
                    <GuestRoute>
                        <Login />
                    </GuestRoute>
                ),
            },
            {
                path: "/register",
                element: (
                    <GuestRoute>
                        <Register />
                    </GuestRoute>
                ),
            },
            {
                path: "/events",
                element: <Events />,
            },
            {
                path: "/events/create",
                element: (
                    <ProtectedRoute roles={["faculty", "admin"]}>
                        <CreateEvent />
                    </ProtectedRoute>
                ),
            },
            {
                path: "/events/:id",
                element: (
                    <ProtectedRoute>
                        <EventDetails />
                    </ProtectedRoute>
                ),
            },
            {
                path: "/events/:id/edit",
                element: (
                    <ProtectedRoute roles={["faculty", "admin"]}>
                        <EditEvent />
                    </ProtectedRoute>
                ),
            },
            {
                path: "/clubs",
                element: <Clubs />,
            },
            {
                path: "/clubs/create",
                element: (
                    <ProtectedRoute roles={["faculty", "admin"]}>
                        <CreateClub />
                    </ProtectedRoute>
                ),
            },
            {
                path: "/clubs/:id",
                element: (
                    <ProtectedRoute>
                        <ClubDetails />
                    </ProtectedRoute>
                ),
            },
        ],
    },

    // ─── Student Routes (DashboardLayout) ───────────
    {
        element: (
            <ProtectedRoute roles={["student"]}>
                <DashboardLayout />
            </ProtectedRoute>
        ),
        children: [
            {
                path: "/student/dashboard",
                element: <StudentDashboard />,
            },
        ],
    },

    // ─── Faculty Routes ───────────────
    {
        element: (
            <ProtectedRoute roles={["faculty"]}>
                <DashboardLayout />
            </ProtectedRoute>
        ),
        children: [
            {
                path: "/faculty/dashboard",
                element: <FacultyDashboard />,
            },
            {
                path: "/faculty/registrations",
                element: <FacultyRegistrations />,
            },
            {
                path: "/faculty/clubs/:id/members",
                element: <ClubMembers />,
            },
        ],
    },

    // ─── Admin Routes ───────────────────────────────
    {
        element: (
            <ProtectedRoute roles={["admin"]}>
                <DashboardLayout />
            </ProtectedRoute>
        ),
        children: [
            {
                path: "/admin/dashboard",
                element: <AdminDashboard />,
            },
        ],
    },
]);

export default router;
