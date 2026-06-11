import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuth } from "../context/AuthContext";
import {
    getMyRegistrations,
    getMyAttendance,
    getNotifications,
    getEventRecommendations,
    markNotificationRead,
    getClubs,
    getMe,
} from "../api";

/* ─── Animation variants ─── */
const fadeIn = {
    hidden: { opacity: 0, y: 16 },
    visible: (i = 0) => ({
        opacity: 1,
        y: 0,
        transition: { duration: 0.4, delay: i * 0.06, ease: "easeOut" },
    }),
};

/* ─── Inline icons ─── */
const Icons = {
    calendar: (
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
        </svg>
    ),
    clock: (
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
    ),
    pin: (
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
        </svg>
    ),
    arrow: (
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
        </svg>
    ),
    check: (
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
    ),
    users: (
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
        </svg>
    ),
    sparkles: (
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.455 2.456L21.75 6l-1.036.259a3.375 3.375 0 00-2.455 2.456z" />
        </svg>
    ),
    bell: (
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
        </svg>
    ),
    mail: (
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
        </svg>
    ),
    user: (
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
        </svg>
    ),
};

const categoryBadgeColors = {
    technical: "bg-cyan-500/10 text-cyan-400 border-cyan-500/20",
    cultural: "bg-rose-500/10 text-rose-400 border-rose-500/20",
    academic: "bg-amber-500/10 text-amber-400 border-amber-500/20",
    sports: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
    social: "bg-violet-500/10 text-violet-400 border-violet-500/20",
    other: "bg-surface-700/30 text-surface-200 border-surface-700/30",
};

const categoryAvatarColors = {
    technical: "from-cyan-500/20 to-blue-500/20 text-cyan-400",
    cultural: "from-rose-500/20 to-pink-500/20 text-rose-400",
    academic: "from-amber-500/20 to-yellow-500/20 text-amber-400",
    sports: "from-emerald-500/20 to-green-500/20 text-emerald-400",
    social: "from-violet-500/20 to-purple-500/20 text-violet-400",
    other: "from-surface-700/20 to-surface-600/20 text-surface-300",
};

/* ─── Helper: format date ─── */
const formatDate = (dateStr) => {
    if (!dateStr) return "";
    const d = new Date(dateStr);
    return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
};

const formatTime = (timeStr) => {
    if (!timeStr) return "";
    const [h, m] = timeStr.split(":");
    const hour = parseInt(h);
    const ampm = hour >= 12 ? "PM" : "AM";
    return `${hour > 12 ? hour - 12 : hour || 12}:${m} ${ampm}`;
};

/* ─── Glass Card wrapper ─── */
const GlassCard = ({ children, className = "", ...props }) => (
    <div
        className={`bg-white/[0.03] border border-white/[0.06] rounded-2xl backdrop-blur-sm ${className}`}
        {...props}
    >
        {children}
    </div>
);

/* ─── Loading skeleton ─── */
const Skeleton = ({ className = "" }) => (
    <div className={`animate-pulse bg-white/[0.06] rounded-lg ${className}`} />
);

/* ─══════════════════════════════════════════════
   MAIN COMPONENT
═══════════════════════════════════════════════ */
const StudentDashboard = () => {
    const { user, setUser } = useAuth();

    // Data states
    const [registrations, setRegistrations] = useState([]);
    const [attendance, setAttendance] = useState([]);
    const [notifications, setNotifications] = useState([]);
    const [recommendations, setRecommendations] = useState([]);
    const [userClubs, setUserClubs] = useState([]);

    // Loading states
    const [loadingRegs, setLoadingRegs] = useState(true);
    const [loadingAttendance, setLoadingAttendance] = useState(true);
    const [loadingNotifs, setLoadingNotifs] = useState(true);
    const [loadingRecs, setLoadingRecs] = useState(true);
    const [loadingClubs, setLoadingClubs] = useState(true);

    // Fetch all data on mount
    useEffect(() => {
        fetchRegistrations();
        fetchAttendance();
        fetchNotifications();
        fetchRecommendations();
        fetchClubs();
    }, []);

    const fetchRegistrations = async () => {
        try {
            const res = await getMyRegistrations({ limit: 50 });
            setRegistrations(res.data.registrations || []);
        } catch (err) {
            console.error("Failed to fetch registrations:", err);
        } finally {
            setLoadingRegs(false);
        }
    };

    const fetchAttendance = async () => {
        try {
            const res = await getMyAttendance({ limit: 50 });
            setAttendance(res.data.attendance || []);
        } catch (err) {
            console.error("Failed to fetch attendance:", err);
        } finally {
            setLoadingAttendance(false);
        }
    };

    const fetchNotifications = async () => {
        try {
            const res = await getNotifications({ limit: 5 });
            setNotifications(res.data.notifications || []);
        } catch (err) {
            console.error("Failed to fetch notifications:", err);
        } finally {
            setLoadingNotifs(false);
        }
    };

    const fetchRecommendations = async () => {
        try {
            const res = await getEventRecommendations();
            setRecommendations(res.data.recommendations || []);
        } catch (err) {
            console.error("Failed to fetch recommendations:", err);
        } finally {
            setLoadingRecs(false);
        }
    };

    const fetchClubs = async () => {
        try {
            const res = await getMe();
            if (res.data && res.data.success) {
                const fetchedUser = res.data.user;
                setUser(fetchedUser);
                setUserClubs(fetchedUser.clubMemberships || []);
            } else if (user?.clubMemberships) {
                setUserClubs(user.clubMemberships);
            }
        } catch (err) {
            console.error("Failed to fetch clubs:", err);
            if (user?.clubMemberships) {
                setUserClubs(user.clubMemberships);
            }
        } finally {
            setLoadingClubs(false);
        }
    };

    const handleMarkNotifRead = async (id) => {
        try {
            await markNotificationRead(id);
            setNotifications((prev) =>
                prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
            );
        } catch (err) {
            console.error("Failed to mark notification read:", err);
        }
    };

    // Derived data
    const upcomingRegistrations = registrations.filter(
        (r) => r.status === "registered" && r.event && new Date(r.event.date) >= new Date()
    );
    const attendedRegistrations = registrations.filter(
        (r) => r.status === "attended"
    );

    const totalRegistered = registrations.filter((r) => r.status !== "cancelled").length;
    const totalAttended = attendance.length;
    const attendanceRate = totalRegistered > 0 ? Math.round((totalAttended / totalRegistered) * 100) : 0;

    const initials = user?.name
        ?.split(" ")
        .map((w) => w[0])
        .join("")
        .toUpperCase()
        .slice(0, 2) || "U";

    return (
        <div className="max-w-[1400px] mx-auto space-y-8">
            {/* ─── Welcome Section ─── */}
            <motion.div variants={fadeIn} initial="hidden" animate="visible" custom={0}>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-bold text-white">
                            Welcome back, {user?.name?.split(" ")[0] || "Student"} 👋
                        </h1>
                        <p className="mt-1 text-surface-200/60 text-sm sm:text-base">
                            {user?.department ? `${user.department}` : ""}
                            {user?.year ? ` · Year ${user.year}` : ""}
                            {!user?.department && !user?.year ? "Your campus activity at a glance" : " — Here's your campus activity"}
                        </p>
                    </div>
                    <Link
                        to="/events"
                        className="group flex items-center gap-2 px-5 py-2.5 bg-primary-600 hover:bg-primary-500 text-white text-sm font-semibold rounded-xl transition-all duration-200 shadow-lg shadow-primary-500/25 hover:shadow-primary-500/40 hover:-translate-y-0.5 shrink-0 w-fit"
                    >
                        Explore Events
                        <span className="group-hover:translate-x-0.5 transition-transform">
                            {Icons.arrow}
                        </span>
                    </Link>
                </div>
            </motion.div>

            {/* ─── Top Row: Registered Events + Profile Summary ─── */}
            <div className="grid lg:grid-cols-3 gap-6">
                {/* Registered Events — takes 2 cols */}
                <motion.div variants={fadeIn} initial="hidden" animate="visible" custom={1} className="lg:col-span-2">
                    <GlassCard className="p-6">
                        <div className="flex items-center justify-between mb-5">
                            <h2 className="text-lg font-semibold text-white">Registered Events</h2>
                            {upcomingRegistrations.length > 0 && (
                                <span className="px-2.5 py-1 text-xs font-medium text-primary-400 bg-primary-500/10 border border-primary-500/20 rounded-full">
                                    {upcomingRegistrations.length} upcoming
                                </span>
                            )}
                        </div>

                        {loadingRegs ? (
                            <div className="space-y-3">
                                {[1, 2, 3].map((i) => (
                                    <Skeleton key={i} className="h-16" />
                                ))}
                            </div>
                        ) : registrations.filter((r) => r.status !== "cancelled").length === 0 ? (
                            <div className="text-center py-10">
                                <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-surface-800 flex items-center justify-center text-surface-200/30">
                                    {Icons.calendar}
                                </div>
                                <p className="text-sm text-surface-200/40">No events registered yet</p>
                                <Link to="/events" className="text-xs text-primary-400 hover:text-primary-300 mt-2 inline-block">
                                    Browse events →
                                </Link>
                            </div>
                        ) : (
                            <div className="space-y-2">
                                {/* Upcoming events */}
                                {upcomingRegistrations.slice(0, 3).map((reg) => (
                                    <div
                                        key={reg._id}
                                        className="group flex items-center justify-between p-3.5 rounded-xl bg-white/[0.02] hover:bg-white/[0.04] border border-white/[0.04] hover:border-white/[0.08] transition-all duration-200"
                                    >
                                        <div className="min-w-0 flex-1">
                                            <h3 className="text-sm font-medium text-white truncate group-hover:text-primary-300 transition-colors">
                                                {reg.event?.title || "Event"}
                                            </h3>
                                            <div className="flex items-center gap-3 mt-1 text-xs text-surface-200/40">
                                                <span className="flex items-center gap-1">
                                                    {Icons.calendar}
                                                    {formatDate(reg.event?.date)}
                                                    {reg.event?.startTime ? ` · ${formatTime(reg.event.startTime)}` : ""}
                                                </span>
                                                {reg.event?.venue && (
                                                    <span className="flex items-center gap-1 hidden sm:flex">
                                                        {Icons.pin}
                                                        <span className="truncate max-w-[120px]">{reg.event.venue}</span>
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                        <span className="px-2.5 py-1 text-xs font-medium text-primary-400 bg-primary-500/10 border border-primary-500/20 rounded-full shrink-0 ml-3">
                                            Upcoming
                                        </span>
                                    </div>
                                ))}

                                {/* Attended events */}
                                {attendedRegistrations.slice(0, 2).map((reg) => (
                                    <div
                                        key={reg._id}
                                        className="group flex items-center justify-between p-3.5 rounded-xl bg-white/[0.02] hover:bg-white/[0.04] border border-white/[0.04] hover:border-white/[0.08] transition-all duration-200"
                                    >
                                        <div className="min-w-0 flex-1">
                                            <h3 className="text-sm font-medium text-white truncate group-hover:text-primary-300 transition-colors">
                                                {reg.event?.title || "Event"}
                                            </h3>
                                            <div className="flex items-center gap-3 mt-1 text-xs text-surface-200/40">
                                                <span className="flex items-center gap-1">
                                                    {Icons.calendar}
                                                    {formatDate(reg.event?.date)}
                                                </span>
                                                {reg.event?.venue && (
                                                    <span className="flex items-center gap-1 hidden sm:flex">
                                                        {Icons.pin}
                                                        <span className="truncate max-w-[120px]">{reg.event.venue}</span>
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                        <span className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-accent-400 bg-accent-500/10 border border-accent-500/20 rounded-full shrink-0 ml-3">
                                            {Icons.check}
                                            Attended
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </GlassCard>
                </motion.div>

                {/* Profile Summary Card */}
                <motion.div variants={fadeIn} initial="hidden" animate="visible" custom={2}>
                    <GlassCard className="p-6 flex flex-col h-full">
                        <div className="flex items-center gap-2 mb-5">
                            <div className="w-5 h-5 rounded bg-primary-500/20 flex items-center justify-center text-primary-400">
                                {Icons.user}
                            </div>
                            <h2 className="text-lg font-semibold text-white">Profile</h2>
                        </div>

                        <div className="flex flex-col items-center text-center flex-1 justify-center">
                            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary-500/30 to-accent-500/30 border border-primary-500/20 flex items-center justify-center text-xl font-bold text-primary-300 mb-4">
                                {initials}
                            </div>
                            <h3 className="text-base font-semibold text-white">{user?.name || "Student"}</h3>
                            <p className="text-xs text-surface-200/50 mt-1">{user?.email || ""}</p>

                            <div className="w-full mt-5 space-y-3">
                                <div className="flex items-center justify-between text-sm">
                                    <span className="text-surface-200/40">Role</span>
                                    <span className="text-white capitalize px-2.5 py-0.5 bg-primary-500/10 border border-primary-500/20 rounded-full text-xs font-medium text-primary-400">
                                        {user?.role || "student"}
                                    </span>
                                </div>
                                {user?.department && (
                                    <div className="flex items-center justify-between text-sm">
                                        <span className="text-surface-200/40">Department</span>
                                        <span className="text-surface-200">{user.department}</span>
                                    </div>
                                )}
                                {user?.year && (
                                    <div className="flex items-center justify-between text-sm">
                                        <span className="text-surface-200/40">Year</span>
                                        <span className="text-surface-200">Year {user.year}</span>
                                    </div>
                                )}
                            </div>
                        </div>
                    </GlassCard>
                </motion.div>
            </div>

            {/* ─── Middle Row: My Clubs + Attendance Overview ─── */}
            <div className="grid lg:grid-cols-2 gap-6">
                {/* My Clubs */}
                <motion.div variants={fadeIn} initial="hidden" animate="visible" custom={3}>
                    <GlassCard className="p-6 h-full">
                        <div className="flex items-center justify-between mb-5">
                            <h2 className="text-lg font-semibold text-white">My Clubs</h2>
                            <Link
                                to="/events"
                                className="text-xs font-medium text-primary-400 hover:text-primary-300 transition-colors"
                            >
                                Explore clubs
                            </Link>
                        </div>

                        {loadingClubs ? (
                            <div className="space-y-3">
                                {[1, 2, 3].map((i) => (
                                    <Skeleton key={i} className="h-14" />
                                ))}
                            </div>
                        ) : userClubs.length === 0 ? (
                            <div className="text-center py-8">
                                <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-surface-800 flex items-center justify-center text-surface-200/30">
                                    {Icons.users}
                                </div>
                                <p className="text-sm text-surface-200/40">Not a member of any club yet</p>
                            </div>
                        ) : (
                            <div className="space-y-2">
                                {userClubs.map((club) => {
                                    const cat = club.category || "other";
                                    const avatarColor = categoryAvatarColors[cat] || categoryAvatarColors.other;
                                    return (
                                        <Link
                                            key={club._id}
                                            to={`/clubs/${club._id}`}
                                            className="group flex items-center justify-between p-3.5 rounded-xl bg-white/[0.02] hover:bg-white/[0.04] border border-white/[0.04] hover:border-white/[0.08] transition-all duration-200"
                                        >
                                            <div className="flex items-center gap-3 min-w-0">
                                                <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${avatarColor} flex items-center justify-center text-sm font-bold shrink-0`}>
                                                    {club.name?.charAt(0) || "C"}
                                                </div>
                                                <div className="min-w-0">
                                                    <h3 className="text-sm font-medium text-white truncate group-hover:text-primary-300 transition-colors">
                                                        {club.name}
                                                    </h3>
                                                    <span className={`inline-block mt-0.5 px-2 py-0.5 rounded-full text-[10px] font-medium border ${categoryBadgeColors[cat] || categoryBadgeColors.other}`}>
                                                        {cat}
                                                    </span>
                                                </div>
                                            </div>
                                            <span className="text-surface-200/30 group-hover:text-surface-200/60 transition-colors">
                                                {Icons.arrow}
                                            </span>
                                        </Link>
                                    );
                                })}
                            </div>
                        )}
                    </GlassCard>
                </motion.div>

                {/* Attendance Overview */}
                <motion.div variants={fadeIn} initial="hidden" animate="visible" custom={4}>
                    <GlassCard className="p-6 h-full flex flex-col">
                        <div className="flex items-center justify-between mb-5 shrink-0">
                            <h2 className="text-lg font-semibold text-white">Event Attendance</h2>
                            {!loadingAttendance && totalRegistered > 0 && (
                                <span className="text-xs text-surface-200/40">
                                    Summary
                                </span>
                            )}
                        </div>

                        {loadingAttendance ? (
                            <div className="space-y-4 flex-1">
                                <Skeleton className="h-20" />
                                <Skeleton className="h-8" />
                            </div>
                        ) : totalRegistered === 0 ? (
                            <div className="text-center py-12 flex-1 flex flex-col justify-center">
                                <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-surface-800 flex items-center justify-center text-surface-200/30">
                                    {Icons.check}
                                </div>
                                <p className="text-sm text-surface-200/40">No attendance data yet</p>
                            </div>
                        ) : (
                            <div className="flex-1 flex flex-col">
                                {/* Side-by-side counters */}
                                <div className="grid grid-cols-2 gap-4 mb-5 shrink-0">
                                    <div className="bg-white/[0.02] border border-white/[0.04] rounded-xl p-4 text-center">
                                        <p className="text-surface-200/40 text-[10px] font-medium uppercase tracking-wider mb-1">Events Registered</p>
                                        <p className="text-2xl font-bold text-primary-400">{totalRegistered}</p>
                                    </div>
                                    <div className="bg-white/[0.02] border border-white/[0.04] rounded-xl p-4 text-center">
                                        <p className="text-surface-200/40 text-[10px] font-medium uppercase tracking-wider mb-1">Events Attended</p>
                                        <p className="text-2xl font-bold text-accent-400">{totalAttended}</p>
                                    </div>
                                </div>

                                {/* Attendance History List */}
                                <div className="border-t border-white/[0.06] pt-4 flex-1 flex flex-col">
                                    <h3 className="text-xs font-semibold uppercase tracking-wider text-surface-200/40 mb-3 shrink-0">
                                        Attendance History
                                    </h3>
                                    <div className="space-y-2 overflow-y-auto max-h-[200px] pr-1 flex-1">
                                        {registrations
                                            .filter((r) => r.status !== "cancelled" && r.event)
                                            .map((reg) => {
                                                const isAttended = reg.status === "attended";
                                                const isPast = new Date(reg.event.date) < new Date();
                                                
                                                let statusLabel = "Upcoming";
                                                let statusClass = "text-primary-400 bg-primary-500/10 border-primary-500/20";
                                                
                                                if (isAttended) {
                                                    statusLabel = "Present";
                                                    statusClass = "text-accent-400 bg-accent-500/10 border-accent-500/20";
                                                } else if (isPast) {
                                                    statusLabel = "Not Attended";
                                                    statusClass = "text-rose-400 bg-rose-500/10 border-rose-500/20";
                                                }
                                                
                                                return (
                                                    <div
                                                        key={reg._id}
                                                        className="flex items-center justify-between p-2.5 bg-white/[0.01] hover:bg-white/[0.02] border border-white/[0.04] rounded-xl transition-all"
                                                    >
                                                        <div className="min-w-0 flex-1">
                                                            <p className="text-xs font-medium text-white truncate">
                                                                {reg.event.title}
                                                            </p>
                                                            <p className="text-[10px] text-surface-200/30 mt-0.5">
                                                                {formatDate(reg.event.date)}
                                                            </p>
                                                        </div>
                                                        <span className={`text-[10px] font-semibold px-2 py-0.5 border rounded-full shrink-0 ml-3 ${statusClass}`}>
                                                            {statusLabel}
                                                        </span>
                                                    </div>
                                                );
                                            })}
                                    </div>
                                </div>
                            </div>
                        )}
                    </GlassCard>
                </motion.div>
            </div>

            {/* ─── Bottom Row: Notifications + AI Recommendations ─── */}
            <div className="grid lg:grid-cols-2 gap-6">
                {/* Notifications */}
                <motion.div variants={fadeIn} initial="hidden" animate="visible" custom={5}>
                    <GlassCard className="p-6 h-full">
                        <div className="flex items-center justify-between mb-5">
                            <div className="flex items-center gap-2">
                                <h2 className="text-lg font-semibold text-white">Notifications</h2>
                                {notifications.filter((n) => !n.isRead).length > 0 && (
                                    <span className="w-5 h-5 flex items-center justify-center text-[10px] font-bold text-white bg-primary-500 rounded-full">
                                        {notifications.filter((n) => !n.isRead).length}
                                    </span>
                                )}
                            </div>
                        </div>

                        {loadingNotifs ? (
                            <div className="space-y-3">
                                {[1, 2, 3].map((i) => (
                                    <Skeleton key={i} className="h-14" />
                                ))}
                            </div>
                        ) : notifications.length === 0 ? (
                            <div className="text-center py-8">
                                <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-surface-800 flex items-center justify-center text-surface-200/30">
                                    {Icons.bell}
                                </div>
                                <p className="text-sm text-surface-200/40">No notifications yet</p>
                            </div>
                        ) : (
                            <div className="space-y-2">
                                {notifications.map((notif) => {
                                    const typeIcon = {
                                        registration: Icons.calendar,
                                        event_approved: Icons.check,
                                        event_rejected: Icons.bell,
                                        reminder: Icons.clock,
                                        general: Icons.bell,
                                    };
                                    const typeColor = {
                                        registration: "text-primary-400 bg-primary-500/10",
                                        event_approved: "text-accent-400 bg-accent-500/10",
                                        event_rejected: "text-rose-400 bg-rose-500/10",
                                        reminder: "text-amber-400 bg-amber-500/10",
                                        general: "text-surface-200/60 bg-surface-700/30",
                                    };

                                    return (
                                        <div
                                            key={notif._id}
                                            onClick={() => !notif.isRead && handleMarkNotifRead(notif._id)}
                                            className={`flex items-start gap-3 p-3.5 rounded-xl border transition-all duration-200 cursor-pointer ${
                                                notif.isRead
                                                    ? "bg-white/[0.01] border-white/[0.04] opacity-60"
                                                    : "bg-white/[0.03] border-white/[0.06] hover:bg-white/[0.05]"
                                            }`}
                                        >
                                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${typeColor[notif.type] || typeColor.general}`}>
                                                {typeIcon[notif.type] || typeIcon.general}
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <h4 className="text-sm font-medium text-white truncate">
                                                    {notif.title}
                                                </h4>
                                                <p className="text-xs text-surface-200/40 line-clamp-1 mt-0.5">
                                                    {notif.message}
                                                </p>
                                            </div>
                                            {!notif.isRead && (
                                                <div className="w-2 h-2 rounded-full bg-primary-500 mt-2 shrink-0" />
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </GlassCard>
                </motion.div>

                {/* AI Recommended Events */}
                <motion.div variants={fadeIn} initial="hidden" animate="visible" custom={6}>
                    <GlassCard className="p-6 h-full relative overflow-hidden">
                        {/* Subtle AI glow */}
                        <div className="absolute -top-16 -right-16 w-32 h-32 bg-purple-500/10 rounded-full blur-[60px] pointer-events-none" />

                        <div className="relative">
                            <div className="flex items-center justify-between mb-5">
                                <div className="flex items-center gap-2">
                                    <div className="w-5 h-5 rounded bg-purple-500/20 flex items-center justify-center text-purple-400">
                                        {Icons.sparkles}
                                    </div>
                                    <h2 className="text-lg font-semibold text-white">AI Recommendations</h2>
                                </div>
                                <span className="text-[10px] font-medium text-purple-400/60 bg-purple-500/10 border border-purple-500/15 rounded-full px-2 py-0.5 uppercase tracking-wider">
                                    AI Powered
                                </span>
                            </div>

                            {loadingRecs ? (
                                <div className="space-y-3">
                                    {[1, 2, 3].map((i) => (
                                        <Skeleton key={i} className="h-16" />
                                    ))}
                                </div>
                            ) : recommendations.length === 0 ? (
                                <div className="text-center py-8">
                                    <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-purple-500/10 flex items-center justify-center text-purple-400/40">
                                        {Icons.sparkles}
                                    </div>
                                    <p className="text-sm text-surface-200/40">
                                        Register for events to get personalized recommendations
                                    </p>
                                    <p className="text-xs text-surface-200/30 mt-1">
                                        Our AI analyzes your interests and activity to suggest events you&apos;ll love
                                    </p>
                                </div>
                            ) : (
                                <div className="space-y-2">
                                    {recommendations.slice(0, 4).map((event) => {
                                        const cat = event.category || "other";
                                        return (
                                            <Link
                                                key={event._id}
                                                to={`/events/${event._id}`}
                                                className="group flex items-center justify-between p-3.5 rounded-xl bg-white/[0.02] hover:bg-white/[0.04] border border-white/[0.04] hover:border-purple-500/20 transition-all duration-200"
                                            >
                                                <div className="min-w-0 flex-1">
                                                    <h3 className="text-sm font-medium text-white truncate group-hover:text-purple-300 transition-colors">
                                                        {event.title}
                                                    </h3>
                                                    <div className="flex items-center gap-2 mt-1">
                                                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium border ${categoryBadgeColors[cat] || categoryBadgeColors.other}`}>
                                                            {cat}
                                                        </span>
                                                        <span className="text-xs text-surface-200/40">
                                                            {formatDate(event.date)}
                                                        </span>
                                                    </div>
                                                    {event.reason && (
                                                        <p className="text-[11px] text-purple-400/50 mt-1 line-clamp-1">
                                                            ✨ {event.reason}
                                                        </p>
                                                    )}
                                                </div>
                                                {event.relevanceScore && (
                                                    <div className="flex flex-col items-end shrink-0 ml-3">
                                                        <span className="text-xs font-bold text-purple-400">
                                                            {Math.round(event.relevanceScore * 100)}%
                                                        </span>
                                                        <span className="text-[10px] text-surface-200/30">match</span>
                                                    </div>
                                                )}
                                            </Link>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </GlassCard>
                </motion.div>
            </div>
        </div>
    );
};

export default StudentDashboard;
