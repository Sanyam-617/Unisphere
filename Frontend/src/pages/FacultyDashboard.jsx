import { useState, useEffect, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "../context/AuthContext";
import {
    getEvents,
    getEventRegistrations,
    getEventAttendance,
    getNotifications,
    markNotificationRead,
    getClubs,
    cancelEvent,
    getEventFeedback,
} from "../api";

/* ─── Animation ─── */
const fadeIn = {
    hidden: { opacity: 0, y: 16 },
    visible: (i = 0) => ({
        opacity: 1,
        y: 0,
        transition: { duration: 0.4, delay: i * 0.06, ease: "easeOut" },
    }),
};

/* ─── Icons ─── */
const I = {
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
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.455 2.456L21.75 6l-1.036.259a3.375 3.375 0 00-2.455 2.456z" />
        </svg>
    ),
    bell: (
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
        </svg>
    ),
    plus: (
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
        </svg>
    ),
    eye: (
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
    ),
};

/* ─── Status config ─── */
const statusConfig = {
    approved: { label: "Approved", bg: "bg-accent-500/10", text: "text-accent-400", border: "border-accent-500/20" },
    pending: { label: "Pending", bg: "bg-amber-500/10", text: "text-amber-400", border: "border-amber-500/20" },
    draft: { label: "Draft", bg: "bg-surface-700/30", text: "text-surface-200/60", border: "border-surface-700/30" },
    rejected: { label: "Rejected", bg: "bg-rose-500/10", text: "text-rose-400", border: "border-rose-500/20" },
    cancelled: { label: "Cancelled", bg: "bg-rose-500/10", text: "text-rose-400", border: "border-rose-500/20" },
    completed: { label: "Completed", bg: "bg-primary-500/10", text: "text-primary-400", border: "border-primary-500/20" },
};

const categoryAvatarColors = {
    technical: "from-cyan-500/20 to-blue-500/20 text-cyan-400",
    cultural: "from-rose-500/20 to-pink-500/20 text-rose-400",
    academic: "from-amber-500/20 to-yellow-500/20 text-amber-400",
    sports: "from-emerald-500/20 to-green-500/20 text-emerald-400",
    social: "from-violet-500/20 to-purple-500/20 text-violet-400",
    other: "from-surface-700/20 to-surface-600/20 text-surface-300",
};

/* ─── Helpers ─── */
const formatDate = (dateStr) => {
    if (!dateStr) return "";
    return new Date(dateStr).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
};
const formatDateShort = (dateStr) => {
    if (!dateStr) return "";
    return new Date(dateStr).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
};
const formatTime = (t) => {
    if (!t) return "";
    const [h, m] = t.split(":");
    const hour = parseInt(h);
    return `${hour > 12 ? hour - 12 : hour || 12}:${m} ${hour >= 12 ? "PM" : "AM"}`;
};
const timeAgo = (dateStr) => {
    if (!dateStr) return "";
    const seconds = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
    if (seconds < 60) return "just now";
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
    return `${Math.floor(seconds / 86400)}d ago`;
};

/* ─── Reusable Components ─── */
const GlassCard = ({ children, className = "" }) => (
    <div className={`bg-white/[0.03] border border-white/[0.06] rounded-2xl backdrop-blur-sm ${className}`}>
        {children}
    </div>
);
const Skeleton = ({ className = "" }) => (
    <div className={`animate-pulse bg-white/[0.06] rounded-lg ${className}`} />
);
const StatusBadge = ({ status }) => {
    const cfg = statusConfig[status] || statusConfig.draft;
    return (
        <span className={`inline-flex items-center px-2.5 py-1 text-xs font-medium rounded-full border ${cfg.bg} ${cfg.text} ${cfg.border}`}>
            {cfg.label}
        </span>
    );
};
const StatCard = ({ label, value, icon, color = "text-white" }) => (
    <div className="bg-white/[0.02] border border-white/[0.04] rounded-xl p-4">
        <div className="flex items-center justify-between mb-2">
            <span className="text-surface-200/40 text-xs font-medium uppercase tracking-wider">{label}</span>
            <span className="text-surface-200/20">{icon}</span>
        </div>
        <p className={`text-2xl font-bold ${color}`}>{value}</p>
    </div>
);

/* ─══════════════════════════════════════════════
   MAIN COMPONENT
═══════════════════════════════════════════════ */
const FacultyDashboard = () => {
    const { user } = useAuth();
    const navigate = useNavigate();

    // Data states
    const [myEvents, setMyEvents] = useState([]);
    const [notifications, setNotifications] = useState([]);
    const [managedClubs, setManagedClubs] = useState([]);
    const [recentRegs, setRecentRegs] = useState([]);
    const [attendanceData, setAttendanceData] = useState({ total: 0, attended: 0 });
    const [eventAttendance, setEventAttendance] = useState([]);
    const [recentFeedback, setRecentFeedback] = useState([]);

    // Loading states
    const [loadingEvents, setLoadingEvents] = useState(true);
    const [loadingNotifs, setLoadingNotifs] = useState(true);
    const [loadingClubs, setLoadingClubs] = useState(true);
    const [loadingRegs, setLoadingRegs] = useState(true);
    const [loadingAttendance, setLoadingAttendance] = useState(true);
    const [loadingFeedback, setLoadingFeedback] = useState(true);

    // Event table state
    const [tableFilter, setTableFilter] = useState("all");
    const [eventToDelete, setEventToDelete] = useState(null);
    const [deleting, setDeleting] = useState(false);
    
    // AI brainstorming concept state
    const [brainstormConcept, setBrainstormConcept] = useState("");

    useEffect(() => {
        fetchMyEvents();
        fetchNotifications();
        fetchManagedClubs();
    }, []);

    /* Fetch events organized by the current user */
    const fetchMyEvents = async () => {
        try {
            // Fetch events organized by the current user at the query level
            const res = await getEvents({ 
                organizer: user?.id || user?._id,
                limit: 100, 
                sort: "-date" 
            });
            const mine = res.data.events || [];
            setMyEvents(mine);

            // Fetch registrations for the first few events (for recent regs)
            await fetchRecentRegistrations(mine);
            // Fetch attendance overview
            await fetchAttendanceOverview(mine);
            // Fetch student feedback
            await fetchRecentFeedback(mine);
        } catch (err) {
            console.error("Failed to fetch events:", err);
        } finally {
            setLoadingEvents(false);
        }
    };

    const fetchRecentFeedback = async (events) => {
        try {
            setLoadingFeedback(true);
            const approvedEvents = events.filter((e) => e.status === "approved" || e.status === "completed");
            const allFeedback = [];
            
            await Promise.all(
                approvedEvents.map(async (event) => {
                    try {
                        const res = await getEventFeedback(event._id);
                        if (res.data && res.data.success) {
                            const items = (res.data.feedbacks || []).map((f) => ({
                                ...f,
                                eventTitle: event.title,
                            }));
                            allFeedback.push(...items);
                        }
                    } catch (err) {
                        console.error(`Error loading feedback for event ${event._id}:`, err);
                    }
                })
            );

            // Sort by date created (newest first)
            allFeedback.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
            setRecentFeedback(allFeedback.slice(0, 5));
        } catch (err) {
            console.error("Failed to fetch recent feedback:", err);
        } finally {
            setLoadingFeedback(false);
        }
    };

    const handleDeleteEvent = async () => {
        if (!eventToDelete) return;
        setDeleting(true);
        try {
            await cancelEvent(eventToDelete._id);
            await fetchMyEvents();
            setEventToDelete(null);
        } catch (err) {
            console.error("Failed to delete event:", err);
            alert(err.response?.data?.message || "Failed to delete event.");
        } finally {
            setDeleting(false);
        }
    };

    const fetchRecentRegistrations = async (events) => {
        try {
            const approvedEvents = events.filter((e) => e.status === "approved").slice(0, 3);
            const allRegs = [];
            for (const event of approvedEvents) {
                try {
                    const res = await getEventRegistrations(event._id);
                    const regs = (res.data.registrations || []).map((r) => ({
                        ...r,
                        eventTitle: event.title,
                        eventDate: event.date,
                    }));
                    allRegs.push(...regs);
                } catch {
                    // Skip if not authorized
                }
            }
            // Sort by registration date, take newest 5
            allRegs.sort((a, b) => new Date(b.registeredAt) - new Date(a.registeredAt));
            setRecentRegs(allRegs.slice(0, 5));
        } catch (err) {
            console.error("Failed to fetch registrations:", err);
        } finally {
            setLoadingRegs(false);
        }
    };

    const fetchAttendanceOverview = async (events) => {
        try {
            let totalReg = 0;
            let totalAttended = 0;
            const completedOrApproved = events.filter(
                (e) => e.status === "approved" || e.status === "completed"
            );

            const breakdown = [];

            for (const event of completedOrApproved) {
                const registered = event.registrationCount || 0;
                let present = 0;
                try {
                    const res = await getEventAttendance(event._id);
                    present = res.data.count || 0;
                } catch {
                    // Skip if not authorized
                }
                totalReg += registered;
                totalAttended += present;

                const percentage = registered > 0 ? Math.round((present / registered) * 100) : 0;
                breakdown.push({
                    eventId: event._id,
                    title: event.title,
                    registered,
                    present,
                    percentage,
                });
            }

            setAttendanceData({ total: totalReg, attended: totalAttended });
            setEventAttendance(breakdown);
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

    const fetchManagedClubs = async () => {
        try {
            const res = await getClubs({ advisor: user?._id || user?.id, approvalStatus: "all", limit: 50 });
            setManagedClubs(res.data.clubs || []);
        } catch (err) {
            console.error("Failed to fetch clubs:", err);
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
            console.error("Failed to mark notification:", err);
        }
    };

    /* Derived stats */
    const stats = useMemo(() => {
        const total = myEvents.length;
        const approved = myEvents.filter((e) => e.status === "approved").length;
        const pending = myEvents.filter((e) => e.status === "pending").length;
        const draft = myEvents.filter((e) => e.status === "draft").length;
        const totalRegs = myEvents.reduce((sum, e) => sum + (e.registrationCount || 0), 0);
        return { total, approved, pending, draft, totalRegs };
    }, [myEvents]);

    const filteredEvents = useMemo(() => {
        if (tableFilter === "all") return myEvents;
        return myEvents.filter((e) => e.status === tableFilter);
    }, [myEvents, tableFilter]);

    const attendanceRate = attendanceData.total > 0
        ? Math.round((attendanceData.attended / attendanceData.total) * 100)
        : 0;

    const roleLabel = "Faculty";

    return (
        <div className="max-w-[1400px] mx-auto space-y-8">

            {/* ─── 1. Welcome Section ─── */}
            <motion.div variants={fadeIn} initial="hidden" animate="visible" custom={0}>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-bold text-white">
                            Welcome back, {user?.name?.split(" ")[0] || roleLabel} 👋
                        </h1>
                        <p className="mt-1 text-surface-200/60 text-sm sm:text-base">
                            {user?.department || ""}{user?.department ? " · " : ""}{roleLabel} Dashboard — Manage your events and clubs
                        </p>
                    </div>
                    <Link
                        to="/events/create"
                        className="group flex items-center gap-2 px-5 py-2.5 bg-primary-600 hover:bg-primary-500 text-white text-sm font-semibold rounded-xl transition-all duration-200 shadow-lg shadow-primary-500/25 hover:shadow-primary-500/40 hover:-translate-y-0.5 shrink-0 w-fit"
                    >
                        {I.plus}
                        Create Event
                    </Link>
                </div>
            </motion.div>

            {/* ─── 2. Event Overview Stats ─── */}
            <motion.div variants={fadeIn} initial="hidden" animate="visible" custom={1}>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <StatCard label="Total Events" value={loadingEvents ? "—" : stats.total} icon={I.calendar} color="text-white" />
                    <StatCard label="Approved" value={loadingEvents ? "—" : stats.approved} icon={I.check} color="text-accent-400" />
                    <StatCard label="Pending" value={loadingEvents ? "—" : stats.pending} icon={I.clock} color="text-amber-400" />
                    <StatCard label="Total Registrations" value={loadingEvents ? "—" : stats.totalRegs} icon={I.users} color="text-primary-400" />
                </div>
            </motion.div>

            {/* ─── 3. Event Management Table ─── */}
            <motion.div variants={fadeIn} initial="hidden" animate="visible" custom={2}>
                <GlassCard className="overflow-hidden">
                    <div className="p-6 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <h2 className="text-lg font-semibold text-white">Event Management</h2>
                        <div className="flex items-center gap-2">
                            {["all", "approved", "pending", "draft", "completed"].map((f) => (
                                <button
                                    key={f}
                                    onClick={() => setTableFilter(f)}
                                    className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all duration-200 cursor-pointer capitalize ${
                                        tableFilter === f
                                            ? "bg-primary-500/15 text-primary-400 border border-primary-500/20"
                                            : "text-surface-200/40 hover:text-surface-200/70 border border-transparent hover:bg-white/[0.04]"
                                    }`}
                                >
                                    {f}
                                </button>
                            ))}
                        </div>
                    </div>

                    {loadingEvents ? (
                        <div className="px-6 pb-6 space-y-3">
                            {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-14" />)}
                        </div>
                    ) : filteredEvents.length === 0 ? (
                        <div className="text-center py-12 px-6">
                            <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-surface-800 flex items-center justify-center text-surface-200/30">
                                {I.calendar}
                            </div>
                            <p className="text-sm text-surface-200/40">
                                {tableFilter === "all" ? "No events created yet" : `No ${tableFilter} events`}
                            </p>
                            <Link to="/events/create" className="text-xs text-primary-400 hover:text-primary-300 mt-2 inline-block">
                                Create your first event →
                            </Link>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="border-t border-b border-white/[0.04]">
                                        <th className="text-left text-xs font-medium text-surface-200/40 uppercase tracking-wider px-6 py-3">Event</th>
                                        <th className="text-left text-xs font-medium text-surface-200/40 uppercase tracking-wider px-4 py-3 hidden md:table-cell">Date</th>
                                        <th className="text-left text-xs font-medium text-surface-200/40 uppercase tracking-wider px-4 py-3 hidden lg:table-cell">Venue</th>
                                        <th className="text-center text-xs font-medium text-surface-200/40 uppercase tracking-wider px-4 py-3 hidden sm:table-cell">Registrations</th>
                                        <th className="text-center text-xs font-medium text-surface-200/40 uppercase tracking-wider px-4 py-3">Status</th>
                                        <th className="text-right text-xs font-medium text-surface-200/40 uppercase tracking-wider px-6 py-3">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredEvents.slice(0, 8).map((event) => (
                                        <tr key={event._id} className="border-b border-white/[0.03] hover:bg-white/[0.02] transition-colors">
                                            <td className="px-6 py-4">
                                                <p className="font-medium text-white truncate max-w-[200px] lg:max-w-[280px]">{event.title}</p>
                                                <p className="text-xs text-surface-200/40 mt-0.5">{event.club?.name || "Independent"}</p>
                                            </td>
                                            <td className="px-4 py-4 text-surface-200/60 hidden md:table-cell whitespace-nowrap">
                                                {formatDateShort(event.date)}
                                            </td>
                                            <td className="px-4 py-4 text-surface-200/50 hidden lg:table-cell">
                                                <span className="truncate max-w-[140px] block">{event.venue || "—"}</span>
                                            </td>
                                            <td className="px-4 py-4 text-center hidden sm:table-cell">
                                                <span className="text-white font-medium">{event.registrationCount || 0}</span>
                                                {event.capacity > 0 && (
                                                    <span className="text-surface-200/30 text-xs">/{event.capacity}</span>
                                                )}
                                            </td>
                                            <td className="px-4 py-4 text-center">
                                                <StatusBadge status={event.status} />
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                <div className="flex items-center justify-end gap-3">
                                                    <Link
                                                        to={`/events/${event._id}`}
                                                        className="inline-flex items-center gap-1 text-xs font-medium text-primary-400 hover:text-primary-300 transition-colors"
                                                    >
                                                        {I.eye}
                                                        View
                                                    </Link>
                                                    <button
                                                        type="button"
                                                        onClick={() => setEventToDelete(event)}
                                                        className="inline-flex items-center gap-1 text-xs font-medium text-red-400 hover:text-red-300 transition-colors cursor-pointer"
                                                    >
                                                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                                                            <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
                                                        </svg>
                                                        Delete
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </GlassCard>
            </motion.div>

            {/* ─── 4 & 5. Recent Registrations + Attendance Overview ─── */}
            <div className="grid lg:grid-cols-2 gap-6">
                {/* Recent Registrations */}
                <motion.div variants={fadeIn} initial="hidden" animate="visible" custom={3}>
                    <GlassCard className="p-6 h-full">
                        <h2 className="text-lg font-semibold text-white mb-5">Recent Registrations</h2>

                        {loadingRegs ? (
                            <div className="space-y-3">
                                {[1, 2, 3].map((i) => <Skeleton key={i} className="h-14" />)}
                            </div>
                        ) : recentRegs.length === 0 ? (
                            <div className="text-center py-8">
                                <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-surface-800 flex items-center justify-center text-surface-200/30">
                                    {I.users}
                                </div>
                                <p className="text-sm text-surface-200/40">No registrations yet</p>
                            </div>
                        ) : (
                            <div className="space-y-2">
                                {recentRegs.map((reg) => (
                                    <div
                                        key={reg._id}
                                        className="flex items-center justify-between p-3.5 rounded-xl bg-white/[0.02] border border-white/[0.04] transition-all duration-200"
                                    >
                                        <div className="flex items-center gap-3 min-w-0">
                                            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-primary-500/20 to-accent-500/20 flex items-center justify-center text-xs font-bold text-primary-300 shrink-0">
                                                {reg.user?.name?.charAt(0)?.toUpperCase() || "?"}
                                            </div>
                                            <div className="min-w-0">
                                                <p className="text-sm font-medium text-white truncate">{reg.user?.name || "Student"}</p>
                                                <p className="text-xs text-surface-200/40 truncate">{reg.eventTitle}</p>
                                            </div>
                                        </div>
                                        <div className="text-right shrink-0 ml-3">
                                            <StatusBadge status={reg.status} />
                                            <p className="text-[10px] text-surface-200/30 mt-1">{timeAgo(reg.registeredAt)}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </GlassCard>
                </motion.div>

                {/* Attendance Overview */}
                <motion.div variants={fadeIn} initial="hidden" animate="visible" custom={4}>
                    <GlassCard className="p-6 h-full flex flex-col">
                        <div className="flex items-center justify-between mb-5 shrink-0">
                            <h2 className="text-lg font-semibold text-white">Event Attendance</h2>
                            {!loadingAttendance && eventAttendance.length > 0 && (
                                <span className="text-xs text-surface-200/40">
                                    Per-event breakdown
                                </span>
                            )}
                        </div>

                        {loadingAttendance ? (
                            <div className="space-y-3 flex-1">
                                {[1, 2, 3].map((i) => <Skeleton key={i} className="h-14" />)}
                            </div>
                        ) : eventAttendance.length === 0 ? (
                            <div className="text-center py-12 flex-1 flex flex-col justify-center">
                                <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-surface-800 flex items-center justify-center text-surface-200/30">
                                    {I.check}
                                </div>
                                <p className="text-sm text-surface-200/40">No attendance records yet</p>
                            </div>
                        ) : (
                            <div className="space-y-3 overflow-y-auto max-h-[350px] pr-1 flex-1">
                                {eventAttendance.map((item) => (
                                    <div
                                        key={item.eventId}
                                        className="p-3.5 rounded-xl bg-white/[0.02] hover:bg-white/[0.04] border border-white/[0.04] hover:border-white/[0.08] transition-all duration-200"
                                    >
                                        <div className="flex justify-between items-start gap-4 mb-2">
                                            <Link to={`/events/${item.eventId}`} className="text-sm font-medium text-white hover:text-primary-300 transition-colors truncate">
                                                {item.title}
                                            </Link>
                                            <span className="text-xs font-bold text-accent-400 shrink-0">{item.percentage}%</span>
                                        </div>
                                        <div className="flex items-center justify-between text-xs text-surface-200/40 mb-2">
                                            <span>Registered: <strong className="text-surface-200/70 font-semibold">{item.registered}</strong></span>
                                            <span>Present: <strong className="text-surface-200/70 font-semibold">{item.present}</strong></span>
                                        </div>
                                        <div className="w-full bg-white/10 rounded-full h-1.5 overflow-hidden">
                                            <div 
                                                className="bg-accent-500 h-full rounded-full transition-all duration-500" 
                                                style={{ width: `${Math.min(item.percentage, 100)}%` }}
                                            />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </GlassCard>
                </motion.div>
            </div>

            {/* ─── 6 & 7. Managed Clubs + Notifications ─── */}
            <div className="grid lg:grid-cols-2 gap-6">
                {/* Managed Clubs */}
                <motion.div variants={fadeIn} initial="hidden" animate="visible" custom={5}>
                    <GlassCard className="p-6 h-full">
                        <div className="flex items-center justify-between mb-5">
                            <h2 className="text-lg font-semibold text-white">Managed Clubs</h2>
                            <Link
                                to="/clubs/create"
                                className="text-xs text-primary-400 hover:text-primary-300 font-semibold uppercase tracking-wider"
                            >
                                + Create Club
                            </Link>
                        </div>

                        {loadingClubs ? (
                            <div className="space-y-3">
                                {[1, 2].map((i) => <Skeleton key={i} className="h-14" />)}
                            </div>
                        ) : managedClubs.length === 0 ? (
                            <div className="text-center py-8">
                                <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-surface-800 flex items-center justify-center text-surface-200/30">
                                    {I.users}
                                </div>
                                <p className="text-sm text-surface-200/40">No clubs managed</p>
                            </div>
                        ) : (
                            <div className="space-y-2">
                                {managedClubs.map((club) => {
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
                                                    <p className="text-xs text-surface-200/40 mt-0.5 capitalize">{cat}</p>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-3 shrink-0 ml-3">
                                                {club.members && (
                                                    <span className="text-xs text-surface-200/30">
                                                        {Array.isArray(club.members) ? club.members.length : 0} members
                                                    </span>
                                                )}
                                                <StatusBadge status={club.approvalStatus || (club.isApproved ? "approved" : "pending")} />
                                            </div>
                                        </Link>
                                    );
                                })}
                            </div>
                        )}
                    </GlassCard>
                </motion.div>

                {/* Notifications */}
                <motion.div variants={fadeIn} initial="hidden" animate="visible" custom={6}>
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
                                {[1, 2, 3].map((i) => <Skeleton key={i} className="h-14" />)}
                            </div>
                        ) : notifications.length === 0 ? (
                            <div className="text-center py-8">
                                <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-surface-800 flex items-center justify-center text-surface-200/30">
                                    {I.bell}
                                </div>
                                <p className="text-sm text-surface-200/40">No notifications yet</p>
                            </div>
                        ) : (
                            <div className="space-y-2">
                                {notifications.map((notif) => {
                                    const typeIcon = {
                                        event_approved: I.check,
                                        event_rejected: I.bell,
                                        registration: I.calendar,
                                        reminder: I.clock,
                                        general: I.bell,
                                    };
                                    const typeColor = {
                                        event_approved: "text-accent-400 bg-accent-500/10",
                                        event_rejected: "text-rose-400 bg-rose-500/10",
                                        registration: "text-primary-400 bg-primary-500/10",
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
                                                <h4 className="text-sm font-medium text-white truncate">{notif.title}</h4>
                                                <p className="text-xs text-surface-200/40 line-clamp-1 mt-0.5">{notif.message}</p>
                                                <p className="text-[10px] text-surface-200/30 mt-1">{timeAgo(notif.createdAt)}</p>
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
            </div>

            {/* ─── Recent Student Feedback ─── */}
            <motion.div variants={fadeIn} initial="hidden" animate="visible" custom={6.5}>
                <GlassCard className="p-6">
                    <h2 className="text-lg font-semibold text-white mb-5">Recent Student Feedback</h2>
                    {loadingFeedback ? (
                        <div className="space-y-3">
                            {[1, 2].map((i) => <Skeleton key={i} className="h-16" />)}
                        </div>
                    ) : recentFeedback.length === 0 ? (
                        <div className="text-center py-8">
                            <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-surface-800 flex items-center justify-center text-surface-200/30">
                                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M11.48 3.499c-.196-.399-.678-.399-.874 0L8.145 8.922 2.19 9.539c-.438.045-.613.595-.282.885l4.477 3.905-1.353 5.864c-.098.428.361.761.738.538l5.23-3.13 5.23 3.13c.378.223.836-.11.738-.538l-1.353-5.864 4.477-3.905c.33-.29.154-.84-.282-.885l-5.955-.617-2.52-5.423z" />
                                </svg>
                            </div>
                            <p className="text-sm text-surface-200/40">No student feedback received yet</p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {recentFeedback.map((fb) => (
                                <div key={fb._id} className="p-4 bg-white/[0.01] hover:bg-white/[0.02] border border-white/[0.04] rounded-xl transition-all flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                                    <div className="space-y-1.5 min-w-0 flex-1">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <span className="text-xs font-bold text-white">{fb.user?.name || "Student"}</span>
                                            <span className="text-[10px] text-surface-200/40 px-2 py-0.5 bg-white/[0.03] border border-white/[0.06] rounded-full capitalize">
                                                {fb.eventTitle}
                                            </span>
                                            <span className="text-[10px] text-surface-200/30">{timeAgo(fb.createdAt)}</span>
                                        </div>
                                        {fb.comment && (
                                            <p className="text-xs sm:text-sm text-surface-200/70 italic leading-relaxed">
                                                "{fb.comment}"
                                            </p>
                                        )}
                                    </div>
                                    <div className="flex items-center gap-1 shrink-0">
                                        {[1, 2, 3, 4, 5].map((star) => (
                                            <svg
                                                key={star}
                                                className={`w-3.5 h-3.5 ${
                                                    star <= fb.rating ? "text-amber-400 fill-current" : "text-white/10"
                                                }`}
                                                viewBox="0 0 20 20"
                                            >
                                                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                                            </svg>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </GlassCard>
            </motion.div>

            {/* ─── 8. AI Assistant ─── */}
            <motion.div variants={fadeIn} initial="hidden" animate="visible" custom={7}>
                <GlassCard className="relative overflow-hidden">
                    {/* Decorative glows */}
                    <div className="absolute -top-24 -right-24 w-48 h-48 bg-purple-500/8 rounded-full blur-[80px] pointer-events-none" />
                    <div className="absolute -bottom-16 -left-16 w-36 h-36 bg-primary-500/6 rounded-full blur-[60px] pointer-events-none" />

                    <div className="relative p-8 sm:p-10">
                        <div className="flex flex-col sm:flex-row sm:items-start gap-6">
                            {/* Icon */}
                            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-500/20 to-violet-600/20 border border-purple-500/20 flex items-center justify-center text-purple-400 shrink-0">
                                {I.sparkles}
                            </div>

                            <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-3 mb-3">
                                    <h2 className="text-xl font-semibold text-white">AI Assistant</h2>
                                </div>
                                <p className="text-sm text-surface-200/50 leading-relaxed mb-6 max-w-2xl">
                                    Need help planning your next campus event or student club? Describe your rough idea or concept below, and let the AI generate suggested titles, category tags, and descriptions.
                                </p>

                                {/* Interactive Brainstorming widget */}
                                <div className="max-w-2xl space-y-4">
                                    <div className="flex flex-col sm:flex-row gap-3">
                                        <input
                                            type="text"
                                            value={brainstormConcept}
                                            onChange={(e) => setBrainstormConcept(e.target.value)}
                                            placeholder="e.g. hands-on IoT coding workshop with Arduino kits"
                                            className="flex-1 px-4 py-3 bg-white/[0.03] border border-white/10 rounded-xl text-sm placeholder-surface-200/30 text-white focus:outline-none focus:border-purple-500 transition-all"
                                        />
                                        <button
                                            type="button"
                                            disabled={!brainstormConcept.trim()}
                                            onClick={() => {
                                                navigate(`/events/create?concept=${encodeURIComponent(brainstormConcept)}`);
                                            }}
                                            className="px-6 py-3 bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white text-sm font-semibold rounded-xl transition-all cursor-pointer whitespace-nowrap"
                                        >
                                            Brainstorm & Create Event
                                        </button>
                                    </div>
                                    <div className="flex items-center gap-2 text-xs text-surface-200/30">
                                        <svg className="w-3.5 h-3.5 text-purple-400/50" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                                        </svg>
                                        Will pre-fill suggested details directly in the creation form
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </GlassCard>
            </motion.div>
            {/* Delete Confirmation Modal */}
            <AnimatePresence>
                {eventToDelete && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
                        onClick={() => setEventToDelete(null)}
                    >
                        <motion.div
                            initial={{ scale: 0.95, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.95, opacity: 0 }}
                            className="bg-surface-900 border border-white/[0.08] rounded-2xl p-6 w-full max-w-md shadow-2xl"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <h3 className="text-lg font-semibold text-white mb-2">Delete Event</h3>
                            <p className="text-sm text-surface-200/60 leading-relaxed mb-6">
                                Are you sure you want to delete <span className="text-white font-bold">"{eventToDelete.title}"</span>? This action will notify all registered users and cannot be undone.
                            </p>
                            <div className="flex items-center justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={() => setEventToDelete(null)}
                                    disabled={deleting}
                                    className="px-4 py-2 text-xs font-medium text-surface-200/60 hover:text-white bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.06] rounded-lg transition-all cursor-pointer disabled:opacity-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    onClick={handleDeleteEvent}
                                    disabled={deleting}
                                    className="px-4 py-2 text-xs font-medium text-white bg-red-600 hover:bg-red-500 rounded-lg transition-all cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                                >
                                    {deleting ? (
                                        <>
                                            <svg className="animate-spin h-3 w-3 text-white" fill="none" viewBox="0 0 24 24">
                                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth={4} />
                                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                            </svg>
                                            Deleting...
                                        </>
                                    ) : (
                                        "Delete Event"
                                    )}
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default FacultyDashboard;
