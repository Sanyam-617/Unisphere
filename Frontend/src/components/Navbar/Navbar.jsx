import { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "../../context/AuthContext";

const Navbar = () => {
    const { user, isAuthenticated, logout } = useAuth();
    const navigate = useNavigate();
    const [scrolled, setScrolled] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);
    const location = useLocation();

    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 20);
        window.addEventListener("scroll", onScroll);
        return () => window.removeEventListener("scroll", onScroll);
    }, []);

    // Close mobile menu on route change
    useEffect(() => {
        setMobileOpen(false);
    }, [location]);

    const navLinks = [
        { name: "Home", href: "/" },
        { name: "Events", href: "/events" },
        { name: "Clubs", href: "/clubs" },
    ];

    const handleAnchorClick = (e, href) => {
        if (href.startsWith("#")) {
            e.preventDefault();
            const el = document.querySelector(href);
            if (el) {
                el.scrollIntoView({ behavior: "smooth" });
            }
        }
    };

    const getDashboardPath = (role) => {
        switch (role) {
            case "admin":
                return "/admin/dashboard";
            case "faculty":
                return "/faculty/dashboard";
            default:
                return "/student/dashboard";
        }
    };

    const handleLogout = () => {
        logout();
        navigate("/");
    };

    const initials = user?.name
        ?.split(" ")
        .map((w) => w[0])
        .join("")
        .toUpperCase()
        .slice(0, 2) || "U";

    return (
        <>
            <motion.nav
                initial={{ y: -100 }}
                animate={{ y: 0 }}
                transition={{ duration: 0.6, ease: "easeOut" }}
                className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
                    scrolled
                        ? "bg-surface-950/80 backdrop-blur-xl border-b border-white/5 shadow-2xl shadow-primary-500/5"
                        : "bg-transparent"
                }`}
            >
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center justify-between h-16 lg:h-20">
                        {/* Logo */}
                        <Link to="/" className="flex items-center gap-2 group">
                            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center shadow-lg shadow-primary-500/25 group-hover:shadow-primary-500/40 transition-shadow">
                                <span className="text-white font-bold text-sm">
                                    U
                                </span>
                            </div>
                            <span className="text-xl font-bold text-white">
                                Uni
                                <span className="text-primary-400">
                                    Sphere
                                </span>
                            </span>
                        </Link>

                        <div className="hidden md:flex items-center gap-1">
                            {navLinks.map((link) => (
                                <Link
                                    key={link.name}
                                    to={link.href}
                                    className="px-4 py-2 text-sm font-medium text-surface-200 hover:text-white rounded-lg hover:bg-white/5 transition-all duration-200"
                                >
                                    {link.name}
                                </Link>
                            ))}
                        </div>

                        {/* Auth Buttons */}
                        <div className="hidden md:flex items-center gap-3">
                            {isAuthenticated && user ? (
                                <>
                                    {/* User Avatar & Name */}
                                    <div className="flex items-center gap-2.5 px-2">
                                        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-500/30 to-accent-500/30 border border-primary-500/20 flex items-center justify-center text-xs font-bold text-primary-300 shrink-0">
                                            {initials}
                                        </div>
                                        <span className="text-sm font-medium text-white max-w-[120px] truncate">
                                            {user.name}
                                        </span>
                                    </div>
                                    <Link
                                        to={getDashboardPath(user.role)}
                                        className="px-4 py-2 text-sm font-semibold text-white bg-primary-600 hover:bg-primary-500 rounded-xl transition-all duration-200 shadow-lg shadow-primary-500/25 hover:shadow-primary-500/40 hover:-translate-y-0.5"
                                    >
                                        Dashboard
                                    </Link>
                                    <button
                                        onClick={handleLogout}
                                        className="px-4 py-2 text-sm font-medium text-surface-200 hover:text-white transition-colors cursor-pointer"
                                    >
                                        Logout
                                    </button>
                                </>
                            ) : (
                                <>
                                    <Link
                                        to="/login"
                                        className="px-4 py-2 text-sm font-medium text-surface-200 hover:text-white transition-colors"
                                    >
                                        Login
                                    </Link>
                                    <Link
                                        to="/register"
                                        className="px-5 py-2.5 text-sm font-semibold text-white bg-primary-600 hover:bg-primary-500 rounded-xl transition-all duration-200 shadow-lg shadow-primary-500/25 hover:shadow-primary-500/40 hover:-translate-y-0.5"
                                    >
                                        Register
                                    </Link>
                                </>
                            )}
                        </div>

                        {/* Mobile Hamburger */}
                        <button
                            onClick={() => setMobileOpen(!mobileOpen)}
                            className="md:hidden flex flex-col gap-1.5 p-2 cursor-pointer"
                            aria-label="Toggle menu"
                        >
                            <motion.span
                                animate={
                                    mobileOpen
                                        ? { rotate: 45, y: 7 }
                                        : { rotate: 0, y: 0 }
                                }
                                className="w-6 h-0.5 bg-white block"
                            />
                            <motion.span
                                animate={
                                    mobileOpen
                                        ? { opacity: 0 }
                                        : { opacity: 1 }
                                }
                                className="w-6 h-0.5 bg-white block"
                            />
                            <motion.span
                                animate={
                                    mobileOpen
                                        ? { rotate: -45, y: -7 }
                                        : { rotate: 0, y: 0 }
                                }
                                className="w-6 h-0.5 bg-white block"
                            />
                        </button>
                    </div>
                </div>
            </motion.nav>

            {/* Mobile Menu */}
            <AnimatePresence>
                {mobileOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        transition={{ duration: 0.2 }}
                        className="fixed inset-x-0 top-16 z-40 md:hidden bg-surface-950/95 backdrop-blur-2xl border-b border-white/5"
                    >
                        <div className="px-4 py-6 flex flex-col gap-2">
                            {navLinks.map((link) => (
                                <Link
                                    key={link.name}
                                    to={link.href}
                                    className="px-4 py-3 text-base font-medium text-surface-200 hover:text-white hover:bg-white/5 rounded-xl transition-colors"
                                >
                                    {link.name}
                                </Link>
                            ))}
                            <hr className="border-white/10 my-2" />
                            {isAuthenticated && user ? (
                                <>
                                    {/* User Avatar & Name */}
                                    <div className="flex items-center gap-3 px-4 py-3 bg-white/[0.02] border border-white/5 rounded-xl mx-4 my-2">
                                        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary-500/30 to-accent-500/30 border border-primary-500/20 flex items-center justify-center text-xs font-bold text-primary-300 shrink-0">
                                            {initials}
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <p className="text-sm font-medium text-white truncate">
                                                {user.name}
                                            </p>
                                            <p className="text-[10px] uppercase tracking-wider text-surface-200/40 font-semibold truncate">
                                                {user.role}
                                            </p>
                                        </div>
                                    </div>
                                    <Link
                                        to={getDashboardPath(user.role)}
                                        className="mx-4 py-3 text-center text-base font-semibold text-white bg-primary-600 hover:bg-primary-500 rounded-xl transition-colors"
                                    >
                                        Dashboard
                                    </Link>
                                    <button
                                        onClick={handleLogout}
                                        className="mx-4 mt-2 py-3 text-center text-base font-medium text-surface-200 hover:text-white hover:bg-white/5 rounded-xl transition-colors cursor-pointer border border-white/10"
                                    >
                                        Logout
                                    </button>
                                </>
                            ) : (
                                <>
                                    <Link
                                        to="/login"
                                        className="px-4 py-3 text-base font-medium text-surface-200 hover:text-white hover:bg-white/5 rounded-xl transition-colors"
                                    >
                                        Login
                                    </Link>
                                    <Link
                                        to="/register"
                                        className="mx-4 mt-2 py-3 text-center text-base font-semibold text-white bg-primary-600 hover:bg-primary-500 rounded-xl transition-colors"
                                    >
                                        Register
                                    </Link>
                                </>
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );
};

export default Navbar;
