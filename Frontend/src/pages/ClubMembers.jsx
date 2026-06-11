import { useState, useEffect, useMemo } from "react";
import { useParams, Link } from "react-router-dom";
import { motion } from "framer-motion";
import Navbar from "../components/Navbar/Navbar";
import Footer from "../components/Footer/Footer";
import { getClub } from "../api";

/* ─── Animation ─── */
const fadeIn = {
    hidden: { opacity: 0, y: 16 },
    visible: (i = 0) => ({
        opacity: 1,
        y: 0,
        transition: { duration: 0.4, delay: i * 0.06, ease: "easeOut" },
    }),
};

const GlassCard = ({ children, className = "" }) => (
    <div className={`bg-white/[0.03] border border-white/[0.06] rounded-2xl backdrop-blur-sm ${className}`}>
        {children}
    </div>
);

const Skeleton = ({ className = "" }) => (
    <div className={`animate-pulse bg-white/[0.06] rounded-lg ${className}`} />
);

const StatCard = ({ label, value, icon, color = "text-white" }) => (
    <div className="bg-white/[0.02] border border-white/[0.04] rounded-xl p-4 flex items-center justify-between">
        <div className="space-y-1">
            <span className="text-surface-200/40 text-xs font-medium uppercase tracking-wider">{label}</span>
            <p className={`text-2xl font-bold ${color}`}>{value}</p>
        </div>
        <div className="text-surface-200/20">{icon}</div>
    </div>
);

const formatDate = (dateStr) => {
    if (!dateStr) return "N/A";
    return new Date(dateStr).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
    });
};

const ClubMembers = () => {
    const { id } = useParams();
    const [club, setClub] = useState(null);
    const [members, setMembers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [searchQuery, setSearchQuery] = useState("");
    const [deptFilter, setDeptFilter] = useState("all");
    const [yearFilter, setYearFilter] = useState("all");

    useEffect(() => {
        const fetchClubMembers = async () => {
            try {
                setLoading(true);
                setError(null);
                const res = await getClub(id);
                if (res.data && res.data.success) {
                    setClub(res.data.club);
                    setMembers(res.data.club.members || []);
                } else {
                    setError("Club not found.");
                }
            } catch (err) {
                console.error("Failed to fetch club members:", err);
                setError("Failed to load club members. Please try again.");
            } finally {
                setLoading(false);
            }
        };

        fetchClubMembers();
    }, [id]);

    // Compute unique departments dynamically from actual members data
    const departments = useMemo(() => {
        const set = new Set();
        members.forEach((m) => {
            if (m.department) {
                set.add(m.department.trim());
            }
        });
        return ["all", ...Array.from(set).sort()];
    }, [members]);

    // Live search and filter computation
    const filteredMembers = useMemo(() => {
        return members.filter((m) => {
            const name = m.name || "";
            const email = m.email || "";
            const query = searchQuery.toLowerCase();

            const matchesSearch =
                name.toLowerCase().includes(query) ||
                email.toLowerCase().includes(query);

            const matchesDept =
                deptFilter === "all" ||
                (m.department && m.department.trim() === deptFilter);

            const matchesYear =
                yearFilter === "all" ||
                (m.year && m.year.toString() === yearFilter);

            return matchesSearch && matchesDept && matchesYear;
        });
    }, [members, searchQuery, deptFilter, yearFilter]);

    // Computed Stats
    const stats = useMemo(() => {
        const total = members.length;
        const totalFiltered = filteredMembers.length;
        const deptCount = departments.length - 1; // Exclude 'all'
        return { total, totalFiltered, deptCount };
    }, [members, filteredMembers, departments]);

    return (
        <div className="min-h-screen bg-surface-950 text-white flex flex-col relative overflow-x-hidden">
            {/* Background Glows */}
            <div className="absolute inset-0 pointer-events-none z-0">
                <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary-600/5 rounded-full blur-[128px]" />
                <div className="absolute top-1/3 right-1/4 w-96 h-96 bg-purple-600/5 rounded-full blur-[128px]" />
            </div>

            <Navbar />

            {/* Main Container */}
            <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-32 pb-24 relative z-10 space-y-8">
                
                {/* Back Link */}
                <div className="mb-6">
                    <Link
                        to={club ? `/clubs/${club._id}` : "/clubs"}
                        className="inline-flex items-center gap-2 text-sm text-surface-200/60 hover:text-white transition-colors"
                    >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                        </svg>
                        Back to {club ? club.name : "Club Details"}
                    </Link>
                </div>

                {loading ? (
                    <div className="space-y-6">
                        <div className="h-10 w-1/3 bg-white/[0.03] rounded-lg animate-pulse" />
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            {[1, 2, 3].map((i) => <Skeleton key={i} className="h-20" />)}
                        </div>
                        <Skeleton className="h-96" />
                    </div>
                ) : error ? (
                    <div className="max-w-md mx-auto py-16 px-6 bg-white/[0.02] border border-white/[0.06] rounded-3xl text-center flex flex-col items-center">
                        <div className="w-16 h-16 rounded-2xl bg-white/[0.03] border border-red-500/20 flex items-center justify-center mb-6 text-red-400">
                            <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                            </svg>
                        </div>
                        <h3 className="text-lg font-bold text-white mb-2">Error Loading Members</h3>
                        <p className="text-sm text-surface-200/50 leading-relaxed mb-6">{error}</p>
                    </div>
                ) : (
                    <>
                        {/* Title and Metadata */}
                        <motion.div variants={fadeIn} initial="hidden" animate="visible" custom={0}>
                            <h1 className="text-2xl sm:text-3xl font-extrabold text-white leading-tight">
                                {club?.name} Members
                            </h1>
                            <p className="mt-1 text-surface-200/60 text-sm">
                                View, search, and filter student members registered in your club
                            </p>
                        </motion.div>

                        {/* Stats Summary cards */}
                        <motion.div variants={fadeIn} initial="hidden" animate="visible" custom={1} className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            <StatCard
                                label="Total Members"
                                value={stats.total}
                                color="text-primary-400"
                                icon={
                                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0zm-13.5 0a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" />
                                    </svg>
                                }
                            />
                            <StatCard
                                label="Filtered Members"
                                value={stats.totalFiltered}
                                color="text-accent-400"
                                icon={
                                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
                                    </svg>
                                }
                            />
                            <StatCard
                                label="Unique Departments"
                                value={stats.deptCount}
                                color="text-white"
                                icon={
                                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                                    </svg>
                                }
                            />
                        </motion.div>

                        {/* Controls Zone */}
                        <motion.div variants={fadeIn} initial="hidden" animate="visible" custom={2} className="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-4 flex flex-col md:flex-row items-center gap-4">
                            {/* Search */}
                            <div className="relative w-full md:flex-1">
                                <input
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder="Search student name or email..."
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
                                {/* Department Filter */}
                                <div className="w-full sm:w-48">
                                    <select
                                        value={deptFilter}
                                        onChange={(e) => setDeptFilter(e.target.value)}
                                        className="w-full px-3 py-2.5 bg-surface-900 border border-white/10 hover:border-white/20 focus:border-primary-500 rounded-xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20 cursor-pointer capitalize"
                                    >
                                        <option value="all" className="bg-surface-950">All Departments</option>
                                        {departments.filter(d => d !== "all").map((dept) => (
                                            <option key={dept} value={dept} className="bg-surface-950">
                                                {dept}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                {/* Year Filter */}
                                <div className="w-full sm:w-44">
                                    <select
                                        value={yearFilter}
                                        onChange={(e) => setYearFilter(e.target.value)}
                                        className="w-full px-3 py-2.5 bg-surface-900 border border-white/10 hover:border-white/20 focus:border-primary-500 rounded-xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20 cursor-pointer"
                                    >
                                        <option value="all" className="bg-surface-950">All Years</option>
                                        {[1, 2, 3, 4, 5, 6].map((yr) => (
                                            <option key={yr} value={yr.toString()} className="bg-surface-950">
                                                Year {yr}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                        </motion.div>

                        {/* Members Table */}
                        <motion.div variants={fadeIn} initial="hidden" animate="visible" custom={3}>
                            <GlassCard className="overflow-hidden">
                                {filteredMembers.length === 0 ? (
                                    <div className="text-center py-16 px-6">
                                        <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-surface-800 flex items-center justify-center text-surface-200/30">
                                            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
                                            </svg>
                                        </div>
                                        <p className="text-sm text-surface-200/40">No matching members found</p>
                                    </div>
                                ) : (
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-sm">
                                            <thead>
                                                <tr className="border-b border-white/[0.04] bg-white/[0.01]">
                                                    <th className="text-left text-xs font-semibold text-surface-200/40 uppercase tracking-wider px-6 py-3.5">Student</th>
                                                    <th className="text-left text-xs font-semibold text-surface-200/40 uppercase tracking-wider px-4 py-3.5">Email</th>
                                                    <th className="text-left text-xs font-semibold text-surface-200/40 uppercase tracking-wider px-4 py-3.5">Department</th>
                                                    <th className="text-center text-xs font-semibold text-surface-200/40 uppercase tracking-wider px-4 py-3.5">Year</th>
                                                    <th className="text-right text-xs font-semibold text-surface-200/40 uppercase tracking-wider px-6 py-3.5">Join Date</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {filteredMembers.map((member) => (
                                                    <tr key={member._id} className="border-b border-white/[0.03] hover:bg-white/[0.01] transition-colors">
                                                        <td className="px-6 py-4 flex items-center gap-3">
                                                            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-500/10 to-accent-500/10 flex items-center justify-center text-xs font-bold text-primary-300 shrink-0">
                                                                {member.name?.charAt(0)?.toUpperCase() || "M"}
                                                            </div>
                                                            <span className="font-semibold text-white truncate max-w-[200px]">{member.name || "Student"}</span>
                                                        </td>
                                                        <td className="px-4 py-4 text-surface-200/60 font-mono text-xs">{member.email}</td>
                                                        <td className="px-4 py-4 text-surface-200/50 capitalize whitespace-nowrap">{member.department || "—"}</td>
                                                        <td className="px-4 py-4 text-center text-surface-200/70 font-medium">
                                                            {member.year ? `Year ${member.year}` : "—"}
                                                        </td>
                                                        <td className="px-6 py-4 text-right text-surface-200/40 whitespace-nowrap">{formatDate(member.createdAt)}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </GlassCard>
                        </motion.div>
                    </>
                )}
            </main>

            <Footer />
        </div>
    );
};

export default ClubMembers;
