import { Outlet } from "react-router-dom";

/**
 * MainLayout — wraps public pages (Landing, Login, Register).
 * No sidebar, no dashboard nav — just a clean layout shell.
 */
const MainLayout = () => {
    return (
        <div className="min-h-screen flex flex-col bg-surface-950">
            <Outlet />
        </div>
    );
};

export default MainLayout;
