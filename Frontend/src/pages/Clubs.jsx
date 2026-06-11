import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import Navbar from "../components/Navbar/Navbar";
import Footer from "../components/Footer/Footer";
import { getClubs } from "../api";

const CATEGORIES = [
    { value: "all", label: "All Clubs" },
    { value: "technical", label: "Technical" },
    { value: "cultural", label: "Cultural" },
    { value: "sports", label: "Sports" },
    { value: "social", label: "Social" },
    { value: "academic", label: "Academic" },
    { value: "other", label: "Other" },
];

const categoryBadgeColors = {
    technical: "bg-cyan-500/10 text-cyan-400 border border-cyan-500/20",
    cultural: "bg-rose-500/10 text-rose-400 border border-rose-500/20",
    academic: "bg-amber-500/10 text-amber-400 border border-amber-500/20",
    sports: "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20",
    social: "bg-purple-500/10 text-purple-400 border border-purple-500/20",
    other: "bg-white/5 text-surface-300 border border-white/5",
};

const categoryAvatarColors = {
    technical: "from-cyan-500/20 to-blue-500/20 text-cyan-400",
    cultural: "from-rose-500/20 to-pink-500/20 text-rose-400",
    academic: "from-amber-500/20 to-yellow-500/20 text-amber-400",
    sports: "from-emerald-500/20 to-green-500/20 text-emerald-400",
    social: "from-purple-500/20 to-violet-500/20 text-purple-400",
    other: "from-surface-700/20 to-surface-600/20 text-surface-300",
};

const Clubs = () => {
    const [clubs, setClubs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [searchTerm, setSearchTerm] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");
    const [selectedCategory, setSelectedCategory] = useState("all");

    // Debounce search input
    useEffect(() => {
        const handler = setTimeout(() => {
            setDebouncedSearch(searchTerm);
        }, 300);
        return () => clearTimeout(handler);
    }, [searchTerm]);

    // Fetch approved clubs from backend
    useEffect(() => {
        const fetchClubs = async () => {
            try {
                setLoading(true);
                setError(null);
                const params = {
                    limit: 100,
                };
                if (debouncedSearch) {
                    params.search = debouncedSearch;
                }
                if (selectedCategory !== "all") {
                    params.category = selectedCategory;
                }
                const res = await getClubs(params);
                if (res.data && res.data.success) {
                    setClubs(res.data.clubs || []);
                } else {
                    setError("Failed to retrieve clubs. Please try again.");
                }
            } catch (err) {
                console.error("Error fetching clubs:", err);
                setError("Could not load clubs. Please check your connection.");
            } finally {
                setLoading(false);
            }
        };

        fetchClubs();
    }, [debouncedSearch, selectedCategory]);

    const handleClearFilters = () => {
        setSearchTerm("");
        setSelectedCategory("all");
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
                        Explore{" "}
                        <span className="bg-gradient-to-r from-primary-400 via-primary-300 to-purple-400 bg-clip-text text-transparent">
                            Clubs
                        </span>
                    </motion.h1>
                    <motion.p
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ duration: 0.5, delay: 0.1 }}
                        className="mt-4 text-base sm:text-lg text-surface-200/60 max-w-xl mx-auto"
                    >
                        Join student groups, pursue your passions, expand your networks, and build leadership skills.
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
                                placeholder="Search clubs by name or description..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full pl-11 pr-4 py-3 bg-white/[0.03] border border-white/10 focus:border-primary-500 rounded-2xl text-sm placeholder-surface-200/30 focus:outline-none focus:ring-2 focus:ring-primary-500/20 transition-all duration-300 text-white"
                            />
                        </div>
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

                {/* Clubs Grid */}
                {loading ? (
                    /* Skeletons */
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {[1, 2, 3, 4, 5, 6].map((i) => (
                            <div
                                key={i}
                                className="animate-pulse bg-white/[0.02] border border-white/[0.04] rounded-2xl overflow-hidden flex flex-col h-[280px]"
                            >
                                <div className="p-6 flex-1 flex flex-col space-y-4">
                                    <div className="flex items-center gap-3">
                                        <div className="w-12 h-12 bg-white/[0.04] rounded-xl shrink-0" />
                                        <div className="space-y-2 flex-1">
                                            <div className="h-5 w-3/4 bg-white/[0.04] rounded" />
                                            <div className="h-3 w-1/3 bg-white/[0.04] rounded" />
                                        </div>
                                    </div>
                                    <div className="space-y-2 pt-2">
                                        <div className="h-3 w-full bg-white/[0.04] rounded" />
                                        <div className="h-3 w-5/6 bg-white/[0.04] rounded" />
                                    </div>
                                    <div className="mt-auto h-10 w-full bg-white/[0.04] rounded-xl" />
                                </div>
                            </div>
                        ))}
                    </div>
                ) : clubs.length === 0 ? (
                    /* Empty State */
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="max-w-md mx-auto py-16 px-6 bg-white/[0.02] border border-white/[0.06] rounded-3xl text-center flex flex-col items-center justify-center"
                    >
                        <div className="w-16 h-16 rounded-2xl bg-white/[0.03] border border-white/[0.06] flex items-center justify-center mb-6 text-surface-200/40">
                            <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198l.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 016 18.719m12 0a5.971 5.971 0 00-.941-3.197m0 0A5.995 5.995 0 0012 12.75a5.995 5.995 0 00-5.058 2.772m0 0a3 3 0 00-4.681 2.72 8.986 8.986 0 003.74.477m.94-3.197a5.971 5.971 0 00-.94 3.197" />
                            </svg>
                        </div>
                        <h3 className="text-lg font-bold text-white mb-2">No Clubs Found</h3>
                        <p className="text-sm text-surface-200/50 leading-relaxed mb-6">
                            We couldn&apos;t find any approved clubs matching your current search criteria or category filter.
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
                    /* Clubs Grid */
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {clubs.map((club, idx) => {
                            const cat = club.category || "other";
                            const avatarColor = categoryAvatarColors[cat] || categoryAvatarColors.other;
                            const memberCount = Array.isArray(club.members) ? club.members.length : 0;
                            const hasLogo = !!club.logo;

                            return (
                                <motion.div
                                    key={club._id}
                                    initial={{ opacity: 0, y: 15 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ duration: 0.4, delay: idx * 0.05 }}
                                    className="group relative bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.06] hover:border-white/[0.12] rounded-2xl overflow-hidden transition-all duration-300 hover:-translate-y-1 flex flex-col justify-between h-[280px]"
                                >
                                    {/* Accent strip on top */}
                                    <div className="h-1 bg-gradient-to-r from-primary-500 to-purple-500" />

                                    <div className="p-6 flex-1 flex flex-col gap-4">
                                        {/* Logo and Name block */}
                                        <div className="flex items-start gap-4">
                                            {hasLogo ? (
                                                <img
                                                    src={club.logo}
                                                    alt={club.name}
                                                    className="w-12 h-12 rounded-xl object-cover border border-white/10"
                                                    onError={(e) => {
                                                        e.target.onerror = null;
                                                        e.target.style.display = "none";
                                                        const placeholder = e.target.nextSibling;
                                                        if (placeholder) placeholder.style.display = "flex";
                                                    }}
                                                />
                                            ) : null}
                                            <div
                                                className={`w-12 h-12 rounded-xl bg-gradient-to-br ${avatarColor} flex items-center justify-center text-lg font-bold shrink-0 border border-white/5`}
                                                style={{ display: hasLogo ? "none" : "flex" }}
                                            >
                                                {club.name?.charAt(0) || "C"}
                                            </div>

                                            <div className="min-w-0 flex-1">
                                                <h3 className="text-base font-bold text-white group-hover:text-primary-300 transition-colors line-clamp-1 leading-snug">
                                                    {club.name}
                                                </h3>
                                                <span className={`inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider ${
                                                    categoryBadgeColors[cat] || categoryBadgeColors.other
                                                }`}>
                                                    {cat}
                                                </span>
                                            </div>
                                        </div>

                                        {/* Description */}
                                        <p className="text-xs text-surface-200/60 line-clamp-3 leading-relaxed">
                                            {club.description || "No description provided."}
                                        </p>
                                    </div>

                                    {/* Footer Info */}
                                    <div className="px-6 pb-6 pt-2 border-t border-white/[0.04]">
                                        <div className="flex items-center justify-between text-xs text-surface-200/50 mb-4">
                                            <div className="flex items-center gap-1.5 min-w-0">
                                                <svg className="w-3.5 h-3.5 text-primary-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                                                    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
                                                </svg>
                                                <span className="truncate">Advisor: {club.advisor?.name || "Independent"}</span>
                                            </div>
                                            <span className="shrink-0">{memberCount} member{memberCount !== 1 ? "s" : ""}</span>
                                        </div>

                                        <Link
                                            to={`/clubs/${club._id}`}
                                            className="w-full inline-block text-center py-2.5 text-xs font-semibold text-white bg-primary-600 hover:bg-primary-500 rounded-xl transition-all duration-200 border border-primary-500/20 hover:border-primary-500/40 shadow-lg shadow-primary-500/10 hover:shadow-primary-500/20"
                                        >
                                            View Club
                                        </Link>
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

export default Clubs;
