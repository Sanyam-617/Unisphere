import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import Navbar from "../components/Navbar/Navbar";
import Footer from "../components/Footer/Footer";
import { getEvents } from "../api";

const CATEGORIES = [
    { value: "all", label: "All Events" },
    { value: "technical", label: "Technical" },
    { value: "cultural", label: "Cultural" },
    { value: "sports", label: "Sports" },
    { value: "social", label: "Social" },
    { value: "academic", label: "Academic" },
    { value: "other", label: "Other" },
];

const LIFECYCLE_FILTERS = [
    { value: "upcoming_ongoing", label: "Upcoming & Ongoing" },
    { value: "upcoming", label: "Upcoming" },
    { value: "ongoing", label: "Ongoing" },
    { value: "completed", label: "Completed" },
    { value: "cancelled", label: "Cancelled" },
    { value: "all", label: "All Events" },
];

const categoryBadgeColors = {
    technical: "bg-cyan-500/10 text-cyan-400 border border-cyan-500/20",
    cultural: "bg-rose-500/10 text-rose-400 border border-rose-500/20",
    academic: "bg-amber-500/10 text-amber-400 border border-amber-500/20",
    sports: "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20",
    social: "bg-purple-500/10 text-purple-400 border border-purple-500/20",
    other: "bg-white/5 text-surface-300 border border-white/5",
};

const formatDate = (dateStr) => {
    if (!dateStr) return "";
    const d = new Date(dateStr);
    return d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
    });
};

const Events = () => {
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [searchTerm, setSearchTerm] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");
    const [selectedCategory, setSelectedCategory] = useState("all");
    const [selectedLifecycle, setSelectedLifecycle] = useState("upcoming_ongoing");

    // Debounce search input
    useEffect(() => {
        const handler = setTimeout(() => {
            setDebouncedSearch(searchTerm);
        }, 300);
        return () => clearTimeout(handler);
    }, [searchTerm]);

    // Fetch approved events from backend
    useEffect(() => {
        const fetchEvents = async () => {
            try {
                setLoading(true);
                setError(null);
                const params = {
                    status: "approved",
                    sort: "-date",
                };
                if (debouncedSearch) {
                    params.search = debouncedSearch;
                }
                if (selectedCategory !== "all") {
                    params.category = selectedCategory;
                }
                if (selectedLifecycle) {
                    params.lifecycle = selectedLifecycle;
                }
                const res = await getEvents(params);
                if (res.data && res.data.success) {
                    setEvents(res.data.events || []);
                } else {
                    setError("Failed to retrieve events. Please try again.");
                }
            } catch (err) {
                console.error("Error fetching events:", err);
                setError("Could not load events. Please check your connection.");
            } finally {
                setLoading(false);
            }
        };

        fetchEvents();
    }, [debouncedSearch, selectedCategory, selectedLifecycle]);

    const handleClearFilters = () => {
        setSearchTerm("");
        setSelectedCategory("all");
        setSelectedLifecycle("upcoming_ongoing");
    };

    return (
        <div className="min-h-screen bg-surface-950 text-white flex flex-col relative overflow-x-hidden">
            {/* Background elements */}
            <div className="absolute inset-0 pointer-events-none z-0">
                <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary-600/5 rounded-full blur-[128px]" />
                <div className="absolute top-1/3 right-1/4 w-96 h-96 bg-purple-600/5 rounded-full blur-[128px]" />
            </div>

            <Navbar />

            {/* Main Content */}
            <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-32 pb-24 relative z-10">
                {/* Header section */}
                <div className="text-center max-w-3xl mx-auto mb-16">
                    <motion.h1
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5 }}
                        className="text-4xl sm:text-5xl font-extrabold text-white tracking-tight"
                    >
                        Discover{" "}
                        <span className="bg-gradient-to-r from-primary-400 via-primary-300 to-purple-400 bg-clip-text text-transparent">
                            Events
                        </span>
                    </motion.h1>
                    <motion.p
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ duration: 0.5, delay: 0.1 }}
                        className="mt-4 text-base sm:text-lg text-surface-200/60 max-w-xl mx-auto"
                    >
                        Explore and register for upcoming university workshops, cultural festivals, sports tournaments, and club meets.
                    </motion.p>
                </div>

                {/* Search & Categories Bar */}
                <div className="mb-12 space-y-6">
                    {/* Search Field */}
                    <div className="max-w-md mx-auto">
                        <div className="relative">
                            <span className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-surface-200/40">
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                </svg>
                            </span>
                            <input
                                type="text"
                                placeholder="Search events by title, description or tags..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full pl-11 pr-4 py-3 bg-white/[0.03] border border-white/10 focus:border-primary-500 rounded-2xl text-sm placeholder-surface-200/30 focus:outline-none focus:ring-2 focus:ring-primary-500/20 transition-all duration-300 text-white"
                            />
                        </div>
                    </div>

                    {/* Lifecycle Filter Chips */}
                    <div className="flex flex-wrap items-center justify-center gap-2 max-w-3xl mx-auto mb-4">
                        {LIFECYCLE_FILTERS.map((lf) => {
                            const isSelected = selectedLifecycle === lf.value;
                            return (
                                <button
                                    key={lf.value}
                                    onClick={() => setSelectedLifecycle(lf.value)}
                                    className={`px-4 py-2 text-xs font-semibold rounded-full border transition-all duration-200 cursor-pointer ${
                                        isSelected
                                            ? "bg-purple-600 text-white border-purple-500 shadow-md shadow-purple-600/20"
                                            : "bg-white/[0.03] text-surface-200/70 border-white/[0.06] hover:bg-white/[0.06] hover:text-white hover:border-white/10"
                                    }`}
                                >
                                    {lf.label}
                                </button>
                            );
                        })}
                    </div>

                    {/* Category Filter Chips */}
                    <div className="flex flex-wrap items-center justify-center gap-2 max-w-3xl mx-auto">
                        {CATEGORIES.map((cat) => {
                            const isSelected = selectedCategory === cat.value;
                            return (
                                <button
                                    key={cat.value}
                                    onClick={() => setSelectedCategory(cat.value)}
                                    className={`px-4 py-2 text-xs font-semibold rounded-full border transition-all duration-200 cursor-pointer ${
                                        isSelected
                                            ? "bg-primary-600 text-white border-primary-500 shadow-md shadow-primary-600/20"
                                            : "bg-white/[0.03] text-surface-200/70 border-white/[0.06] hover:bg-white/[0.06] hover:text-white hover:border-white/10"
                                    }`}
                                >
                                    {cat.label}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Error Banner */}
                {error && (
                    <div className="max-w-md mx-auto mb-12 p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-center text-red-400 text-sm">
                        {error}
                    </div>
                )}

                {/* Event Cards Grid */}
                {loading ? (
                    /* Skeletons */
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {[1, 2, 3, 4, 5, 6].map((i) => (
                            <div
                                key={i}
                                className="animate-pulse bg-white/[0.02] border border-white/[0.04] rounded-2xl overflow-hidden flex flex-col h-[420px]"
                            >
                                <div className="h-44 bg-white/[0.04]" />
                                <div className="p-6 flex-1 flex flex-col space-y-4">
                                    <div className="h-4 w-20 bg-white/[0.04] rounded" />
                                    <div className="h-6 w-3/4 bg-white/[0.04] rounded" />
                                    <div className="space-y-2 pt-2">
                                        <div className="h-3 w-1/2 bg-white/[0.04] rounded" />
                                        <div className="h-3 w-2/3 bg-white/[0.04] rounded" />
                                        <div className="h-3 w-1/3 bg-white/[0.04] rounded" />
                                    </div>
                                    <div className="mt-auto h-10 w-full bg-white/[0.04] rounded-xl" />
                                </div>
                            </div>
                        ))}
                    </div>
                ) : events.length === 0 ? (
                    /* Empty State */
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="max-w-md mx-auto py-16 px-6 bg-white/[0.02] border border-white/[0.06] rounded-3xl text-center flex flex-col items-center justify-center"
                    >
                        <div className="w-16 h-16 rounded-2xl bg-white/[0.03] border border-white/[0.06] flex items-center justify-center mb-6 text-surface-200/40">
                            <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5m-9 3.75h.008v.008H12v-.008z" />
                            </svg>
                        </div>
                        <h3 className="text-lg font-bold text-white mb-2">No Events Found</h3>
                        <p className="text-sm text-surface-200/50 leading-relaxed mb-6">
                            We couldn&apos;t find any approved events matching your current search criteria or category filter.
                        </p>
                        {(searchTerm || selectedCategory !== "all") && (
                            <button
                                onClick={handleClearFilters}
                                className="px-5 py-2.5 bg-white/5 hover:bg-white/10 text-white text-xs font-semibold rounded-xl border border-white/10 hover:border-white/20 transition-all duration-200 cursor-pointer"
                            >
                                Clear Search & Filters
                            </button>
                        )}
                    </motion.div>
                ) : (
                    /* Events Grid */
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {events.map((event, idx) => {
                            const eventCategory = event.category || "other";
                            const hasBanner = !!event.banner;
                            const organizerName = event.club?.name || event.organizer?.name || "Independent Organizer";

                            return (
                                <motion.div
                                    key={event._id}
                                    initial={{ opacity: 0, y: 15 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ duration: 0.4, delay: idx * 0.05 }}
                                    className="group relative bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.06] hover:border-white/[0.12] rounded-2xl overflow-hidden transition-all duration-300 hover:-translate-y-1 flex flex-col h-[420px]"
                                >
                                    {/* Accent strip on top */}
                                    <div className="h-1 bg-gradient-to-r from-primary-500 to-purple-500" />

                                    {/* Image area */}
                                    <div className="relative h-44 overflow-hidden bg-surface-900 flex items-center justify-center">
                                        {hasBanner ? (
                                            <img
                                                src={event.banner}
                                                alt={event.title}
                                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                                onError={(e) => {
                                                    e.target.onerror = null;
                                                    e.target.style.display = "none";
                                                    // Show fallback styling
                                                    const parent = e.target.parentElement;
                                                    if (parent) {
                                                        const placeholder = parent.querySelector(".fallback-bg");
                                                        if (placeholder) placeholder.style.display = "flex";
                                                    }
                                                }}
                                            />
                                        ) : null}

                                        {/* Fallback placeholder */}
                                        <div
                                            className="fallback-bg absolute inset-0 bg-gradient-to-br from-primary-950/80 via-surface-900 to-purple-950/80 flex flex-col items-center justify-center p-4"
                                            style={{ display: hasBanner ? "none" : "flex" }}
                                        >
                                            <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-primary-400 mb-2">
                                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                                                    <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
                                                </svg>
                                            </div>
                                            <span className="text-[10px] uppercase tracking-wider text-surface-200/40 font-semibold">UniSphere Event</span>
                                        </div>

                                        {/* Category Badge */}
                                        <span className={`absolute top-4 left-4 px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider ${
                                            categoryBadgeColors[eventCategory] || categoryBadgeColors.other
                                        }`}>
                                            {eventCategory}
                                        </span>

                                        {/* Mode / Type badge */}
                                        <span className="absolute top-4 right-4 px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-white/10 text-white backdrop-blur-md border border-white/10 capitalize">
                                            {event.mode || "offline"}
                                        </span>

                                        {/* Lifecycle Badge */}
                                        {event.lifecycleStatus && (
                                            <span className={`absolute bottom-4 right-4 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border backdrop-blur-md ${
                                                event.lifecycleStatus === "upcoming" ? "bg-cyan-950/80 text-cyan-400 border-cyan-500/30" :
                                                event.lifecycleStatus === "ongoing" ? "bg-amber-950/80 text-amber-400 border-amber-500/30" :
                                                event.lifecycleStatus === "completed" ? "bg-emerald-950/80 text-emerald-400 border-emerald-500/30" :
                                                "bg-red-950/80 text-red-400 border-red-500/30"
                                            }`}>
                                                {event.lifecycleStatus}
                                            </span>
                                        )}
                                    </div>

                                    {/* Card content */}
                                    <div className="p-5 flex-1 flex flex-col justify-between min-h-0">
                                        <div className="space-y-3 min-h-0">
                                            <h3 className="text-base font-bold text-white group-hover:text-primary-300 transition-colors line-clamp-1 leading-snug">
                                                {event.title}
                                            </h3>

                                            {/* Details section */}
                                            <div className="space-y-2 text-xs text-surface-200/60">
                                                {/* Date */}
                                                <div className="flex items-center gap-2">
                                                    <svg className="w-3.5 h-3.5 text-primary-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                    </svg>
                                                    <span className="truncate">
                                                        {formatDate(event.date)}
                                                        {event.startTime ? ` · ${event.startTime}` : ""}
                                                    </span>
                                                </div>

                                                {/* Venue */}
                                                <div className="flex items-center gap-2">
                                                    <svg className="w-3.5 h-3.5 text-primary-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                                        <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                                                    </svg>
                                                    <span className="truncate">{event.venue || "TBD"}</span>
                                                </div>

                                                {/* Organizer */}
                                                <div className="flex items-center gap-2">
                                                    <svg className="w-3.5 h-3.5 text-primary-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                                                    </svg>
                                                    <span className="truncate">{organizerName}</span>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Lower section */}
                                        <div className="mt-4 pt-4 border-t border-white/[0.06]">
                                            <div className="flex items-center justify-between text-xs text-surface-200/50 mb-3">
                                                <div className="flex items-center gap-1">
                                                    <svg className="w-3.5 h-3.5 text-accent-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                    </svg>
                                                    <span>{event.registrationCount || 0} registered</span>
                                                </div>
                                                {event.capacity > 0 && (
                                                    <span>Limit: {event.capacity}</span>
                                                )}
                                            </div>

                                            <Link
                                                to={`/events/${event._id}`}
                                                className="w-full inline-block text-center py-2.5 text-xs font-semibold text-white bg-primary-600 hover:bg-primary-500 rounded-xl transition-all duration-200 border border-primary-500/20 hover:border-primary-500/40 shadow-lg shadow-primary-500/10 hover:shadow-primary-500/20"
                                            >
                                                View Details
                                            </Link>
                                        </div>
                                    </div>
                                </motion.div>
                            );
                        })}
                    </div>
                )}
            </main>

            <Footer />
        </div>
    );
};

export default Events;
