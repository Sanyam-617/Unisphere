import { useState, useEffect, useMemo } from "react";
import { motion } from "framer-motion";
import { useAuth } from "../context/AuthContext";
import { getEvents, getEventRegistrations, markAttendance } from "../api";

const statusBadgeColors = {
    registered: "bg-primary-500/10 text-primary-400 border border-primary-500/20",
    attended: "bg-accent-500/10 text-accent-400 border border-accent-500/20",
    cancelled: "bg-rose-500/10 text-rose-400 border border-rose-500/20",
};

const CATEGORIES = [
    { value: "all", label: "All Categories" },
    { value: "technical", label: "Technical" },
    { value: "cultural", label: "Cultural" },
    { value: "sports", label: "Sports" },
    { value: "social", label: "Social" },
    { value: "academic", label: "Academic" },
    { value: "other", label: "Other" },
];

const STATUSES = [
    { value: "all", label: "All Statuses" },
    { value: "registered", label: "Registered" },
    { value: "attended", label: "Attended" },
    { value: "cancelled", label: "Cancelled" },
];

const formatDate = (dateStr) => {
    if (!dateStr) return "";
    return new Date(dateStr).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
};

const FacultyRegistrations = () => {
    const { user } = useAuth();
    const [registrations, setRegistrations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [categoryFilter, setCategoryFilter] = useState("all");
    const [markingIds, setMarkingIds] = useState([]);

    useEffect(() => {
        const fetchRegistrationsData = async () => {
            try {
                setLoading(true);
                // 1. Fetch faculty's own events (limit 100)
                const eventsRes = await getEvents({ 
                    organizer: user?.id || user?._id,
                    limit: 100 
                });
                if (eventsRes.data && eventsRes.data.success) {
                    const myEvents = eventsRes.data.events || [];

                    // 2. Fetch registrations for all faculty events in parallel
                    const allRegs = [];
                    await Promise.all(
                        myEvents.map(async (event) => {
                            try {
                                const regRes = await getEventRegistrations(event._id);
                                if (regRes.data && regRes.data.success) {
                                    const regs = (regRes.data.registrations || []).map((r) => ({
                                        ...r,
                                        eventName: event.title,
                                        eventCategory: event.category,
                                    }));
                                    allRegs.push(...regs);
                                }
                            } catch (err) {
                                console.error(`Error loading registrations for event ${event._id}:`, err);
                            }
                        })
                    );

                    // Sort registrations by registration date (newest first)
                    allRegs.sort((a, b) => new Date(b.registeredAt) - new Date(a.registeredAt));
                    setRegistrations(allRegs);
                }
            } catch (err) {
                console.error("Failed to fetch faculty event registrations:", err);
            } finally {
                setLoading(false);
            }
        };

        if (user) {
            fetchRegistrationsData();
        }
    }, [user]);

    const handleToggleAttendance = async (regId, currentStatus) => {
        const targetStatus = currentStatus === "attended" ? "absent" : "attended";
        try {
            setMarkingIds((prev) => [...prev, regId]);
            const res = await markAttendance({ registrationId: regId, status: targetStatus });
            if (res.data && res.data.success) {
                setRegistrations((prev) =>
                    prev.map((r) =>
                        r._id === regId ? { ...r, status: res.data.registration.status } : r
                    )
                );
            }
        } catch (err) {
            console.error("Failed to mark attendance:", err);
            alert(err.response?.data?.message || "Failed to update attendance.");
        } finally {
            setMarkingIds((prev) => prev.filter((id) => id !== regId));
        }
    };

    // Live search and filter computation
    const filteredRegistrations = useMemo(() => {
        return registrations.filter((reg) => {
            const studentName = reg.user?.name || "";
            const studentEmail = reg.user?.email || "";
            const eventName = reg.eventName || "";
            const query = searchQuery.toLowerCase();

            const matchesSearch =
                studentName.toLowerCase().includes(query) ||
                studentEmail.toLowerCase().includes(query) ||
                eventName.toLowerCase().includes(query);

            const matchesStatus = statusFilter === "all" || reg.status === statusFilter;
            const matchesCategory = categoryFilter === "all" || reg.eventCategory === categoryFilter;

            return matchesSearch && matchesStatus && matchesCategory;
        });
    }, [registrations, searchQuery, statusFilter, categoryFilter]);

    return (
        <div className="max-w-[1400px] mx-auto space-y-8 pb-12">
            
            {/* Header */}
            <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-white">Event Registrations</h1>
                <p className="mt-1 text-surface-200/60 text-sm">
                    Monitor student check-ins, registrations, and attendance across your events
                </p>
            </div>

            {/* Controls Zone */}
            <div className="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-4 flex flex-col md:flex-row items-center gap-4">
                {/* Search */}
                <div className="relative w-full md:flex-1">
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search student name, email, or event title..."
                        className="w-full pl-10 pr-4 py-2.5 bg-white/[0.02] border border-white/10 hover:border-white/20 focus:border-primary-500 rounded-xl text-sm placeholder-surface-200/30 text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20 transition-all"
                    />
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-surface-200/30">
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                        </svg>
                    </span>
                </div>

                {/* Dropdowns */}
                <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 w-full md:w-auto shrink-0">
                    
                    {/* Status filter */}
                    <div className="w-full sm:w-44">
                        <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            className="w-full px-3 py-2.5 bg-surface-900 border border-white/10 hover:border-white/20 focus:border-primary-500 rounded-xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20 cursor-pointer"
                        >
                            {STATUSES.map((status) => (
                                <option key={status.value} value={status.value} className="bg-surface-950">
                                    {status.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Category Filter */}
                    <div className="w-full sm:w-44">
                        <select
                            value={categoryFilter}
                            onChange={(e) => setCategoryFilter(e.target.value)}
                            className="w-full px-3 py-2.5 bg-surface-900 border border-white/10 hover:border-white/20 focus:border-primary-500 rounded-xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20 cursor-pointer"
                        >
                            {CATEGORIES.map((cat) => (
                                <option key={cat.value} value={cat.value} className="bg-surface-950">
                                    {cat.label}
                                </option>
                            ))}
                        </select>
                    </div>

                </div>
            </div>

            {/* List Zone */}
            <div className="bg-white/[0.03] border border-white/[0.06] rounded-2xl overflow-hidden">
                {loading ? (
                    <div className="p-6 space-y-4">
                        {[1, 2, 3, 4, 5].map((i) => (
                            <div key={i} className="animate-pulse flex items-center justify-between p-4 bg-white/[0.02] border border-white/[0.04] rounded-xl">
                                <div className="flex items-center gap-3 w-1/3">
                                    <div className="w-9 h-9 bg-white/[0.06] rounded-full" />
                                    <div className="h-4 bg-white/[0.06] rounded w-2/3" />
                                </div>
                                <div className="h-4 bg-white/[0.06] rounded w-1/4" />
                                <div className="h-4 bg-white/[0.06] rounded w-20" />
                            </div>
                        ))}
                    </div>
                ) : filteredRegistrations.length === 0 ? (
                    <div className="text-center py-16 px-6">
                        <div className="w-12 h-12 mx-auto mb-4 rounded-xl bg-surface-800 flex items-center justify-center text-surface-200/30">
                            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                        </div>
                        <p className="text-sm text-surface-200/50 font-medium">No registrations found</p>
                        <p className="text-xs text-surface-200/30 mt-1">
                            {registrations.length === 0
                                ? "No students have registered for your events yet."
                                : "Try adjusting your filters or search keywords."}
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b border-white/[0.04] text-surface-200/40 text-xs font-medium uppercase tracking-wider">
                                    <th className="text-left px-6 py-4">Student</th>
                                    <th className="text-left px-4 py-4">Event</th>
                                    <th className="text-left px-4 py-4 hidden md:table-cell">Registration Date</th>
                                    <th className="text-center px-6 py-4">Status</th>
                                    <th className="text-right px-6 py-4">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredRegistrations.map((reg) => {
                                    const statusVal = reg.status || "registered";
                                    return (
                                        <tr key={reg._id} className="border-b border-white/[0.03] hover:bg-white/[0.01] transition-colors">
                                            
                                            {/* Student Info */}
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-primary-500/20 to-accent-500/20 flex items-center justify-center text-xs font-bold text-primary-300 shrink-0">
                                                        {reg.user?.name?.charAt(0)?.toUpperCase() || "?"}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <p className="font-medium text-white truncate max-w-[150px] sm:max-w-[200px]">
                                                            {reg.user?.name || "Student"}
                                                        </p>
                                                        <p className="text-xs text-surface-200/40 truncate max-w-[150px] sm:max-w-[200px] mt-0.5">
                                                            {reg.user?.email || "Unknown Email"}
                                                        </p>
                                                    </div>
                                                </div>
                                            </td>

                                            {/* Event Name */}
                                            <td className="px-4 py-4">
                                                <p className="font-medium text-white/90 truncate max-w-[180px] sm:max-w-[260px]">
                                                    {reg.eventName}
                                                </p>
                                                <span className="capitalize text-[10px] text-surface-200/40 px-2 py-0.5 bg-white/[0.03] border border-white/[0.06] rounded-full mt-1 inline-block">
                                                    {reg.eventCategory}
                                                </span>
                                            </td>

                                            {/* Registration Date */}
                                            <td className="px-4 py-4 text-surface-200/60 hidden md:table-cell whitespace-nowrap">
                                                {formatDate(reg.registeredAt)}
                                            </td>

                                            {/* Attendance Status */}
                                            <td className="px-6 py-4 text-center whitespace-nowrap">
                                                <span className={`inline-flex items-center px-2.5 py-1 text-xs font-medium rounded-full border capitalize ${statusBadgeColors[statusVal]}`}>
                                                    {statusVal}
                                                </span>
                                            </td>
                                            
                                            {/* Actions */}
                                            <td className="px-6 py-4 text-right whitespace-nowrap">
                                                {statusVal !== "cancelled" ? (
                                                    <button
                                                        onClick={() => handleToggleAttendance(reg._id, statusVal)}
                                                        disabled={markingIds.includes(reg._id)}
                                                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                                            statusVal === "attended"
                                                                ? "bg-rose-500/10 text-rose-400 border border-rose-500/20 hover:bg-rose-500/20"
                                                                : "bg-primary-500/10 text-primary-400 border border-primary-500/20 hover:bg-primary-500/20"
                                                        }`}
                                                    >
                                                        {markingIds.includes(reg._id) ? (
                                                            <div className="w-14 flex justify-center">
                                                                <svg className="animate-spin h-3.5 w-3.5 text-current" fill="none" viewBox="0 0 24 24">
                                                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth={4} />
                                                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                                                </svg>
                                                            </div>
                                                        ) : statusVal === "attended" ? (
                                                            "Mark Absent"
                                                        ) : (
                                                            "Mark Present"
                                                        )}
                                                    </button>
                                                ) : (
                                                    <span className="text-xs text-surface-200/20">—</span>
                                                )}
                                            </td>

                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

        </div>
    );
};

export default FacultyRegistrations;
