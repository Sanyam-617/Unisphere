import { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "../context/AuthContext";
import {
    getDashboardStats,
    getEvents,
    getUsers,
    getClubs,
    getNotifications,
    markNotificationRead,
    markAllNotificationsRead,
    approveEvent,
    rejectEvent,
    approveClub,
    rejectClub,
    getAnalyticsEvents,
    getAIAnalyticsInsights,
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
    users: (
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
        </svg>
    ),
    calendar: (
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
        </svg>
    ),
    club: (
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198l.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 016 18.719m12 0a5.971 5.971 0 00-.941-3.197m0 0A5.995 5.995 0 0012 12.75a5.995 5.995 0 00-5.058 2.772m0 0a3 3 0 00-4.681 2.72 8.986 8.986 0 003.74.477m.94-3.197a5.971 5.971 0 00-.94 3.197M15 6.75a3 3 0 11-6 0 3 3 0 016 0zm6 3a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0zm-13.5 0a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" />
        </svg>
    ),
    clock: (
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
    ),
    check: (
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
    ),
    x: (
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 9.75l4.5 4.5m0-4.5l-4.5 4.5M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
    ),
    bell: (
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
        </svg>
    ),
    sparkles: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.455 2.456L21.75 6l-1.036.259a3.375 3.375 0 00-2.455 2.456z" />
        </svg>
    ),
    activity: (
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" />
        </svg>
    ),
    shield: (
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
        </svg>
    ),
    academic: (
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4.26 10.147a60.436 60.436 0 00-.491 6.347A48.627 48.627 0 0112 20.904a48.627 48.627 0 018.232-4.41 60.46 60.46 0 00-.491-6.347m-15.482 0a50.57 50.57 0 00-2.658-.813A59.905 59.905 0 0112 3.493a59.902 59.902 0 0110.399 5.84c-.896.248-1.783.52-2.658.814m-15.482 0A50.697 50.697 0 0112 13.489a50.702 50.702 0 017.74-3.342M6.75 15a.75.75 0 100-1.5.75.75 0 000 1.5zm0 0v-3.675A55.378 55.378 0 0112 8.443m-7.007 11.55A5.981 5.981 0 006.75 15.75v-1.5" />
        </svg>
    ),
    arrow: (
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
        </svg>
    ),
    eye: (
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
    ),
};

/* ─── Status Config ─── */
const statusConfig = {
    approved: { label: "Approved", bg: "bg-accent-500/10", text: "text-accent-400", border: "border-accent-500/20" },
    pending: { label: "Pending", bg: "bg-amber-500/10", text: "text-amber-400", border: "border-amber-500/20" },
    rejected: { label: "Rejected", bg: "bg-rose-500/10", text: "text-rose-400", border: "border-rose-500/20" },
    cancelled: { label: "Cancelled", bg: "bg-rose-500/10", text: "text-rose-400", border: "border-rose-500/20" },
    completed: { label: "Completed", bg: "bg-primary-500/10", text: "text-primary-400", border: "border-primary-500/20" },
    draft: { label: "Draft", bg: "bg-surface-700/30", text: "text-surface-200/60", border: "border-surface-700/30" },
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

/* ─── Overview Stat Card ─── */
const OverviewStatCard = ({ label, value, icon, iconBg, loading }) => (
    <div className="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-5 hover:bg-white/[0.05] hover:border-white/[0.10] transition-all duration-300 group">
        <div className="flex items-center justify-between mb-3">
            <span className="text-surface-200/50 text-xs font-medium uppercase tracking-wider">{label}</span>
            <div className={`w-9 h-9 rounded-xl ${iconBg} flex items-center justify-center transition-transform duration-300 group-hover:scale-110`}>
                {icon}
            </div>
        </div>
        {loading ? (
            <Skeleton className="h-9 w-20" />
        ) : (
            <p className="text-3xl font-bold text-white">{value}</p>
        )}
    </div>
);

/* ═══════════════════════════════════════════════
   AI CAMPUS INSIGHTS PANEL
═══════════════════════════════════════════════ */
const insightCategoryStyles = {
    engagement: { color: "text-cyan-400", bg: "bg-cyan-500/10", border: "border-cyan-500/20", glow: "from-cyan-500/10 to-blue-500/10" },
    trends: { color: "text-amber-400", bg: "bg-amber-500/10", border: "border-amber-500/20", glow: "from-amber-500/10 to-orange-500/10" },
    recommendations: { color: "text-accent-400", bg: "bg-accent-500/10", border: "border-accent-500/20", glow: "from-accent-500/10 to-emerald-500/10" },
    participation: { color: "text-violet-400", bg: "bg-violet-500/10", border: "border-violet-500/20", glow: "from-violet-500/10 to-purple-500/10" },
    general: { color: "text-primary-400", bg: "bg-primary-500/10", border: "border-primary-500/20", glow: "from-primary-500/10 to-blue-500/10" },
};

const insightCategoryIcons = {
    engagement: (
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
        </svg>
    ),
    trends: (
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18L9 11.25l4.306 4.307a11.95 11.95 0 015.814-5.519l2.74-1.22m0 0l-5.94-2.28m5.94 2.28l-2.28 5.941" />
        </svg>
    ),
    recommendations: (
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 18v-5.25m0 0a6.01 6.01 0 001.5-.189m-1.5.189a6.01 6.01 0 01-1.5-.189m3.75 7.478a12.06 12.06 0 01-4.5 0m3.75 2.383a14.406 14.406 0 01-3 0M14.25 18v-.192c0-.983.658-1.823 1.508-2.316a7.5 7.5 0 10-7.517 0c.85.493 1.509 1.333 1.509 2.316V18" />
        </svg>
    ),
    participation: (
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
        </svg>
    ),
    general: (
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.455 2.456L21.75 6l-1.036.259a3.375 3.375 0 00-2.455 2.456z" />
        </svg>
    ),
};

const classifyInsight = (text) => {
    const lower = text.toLowerCase();
    if (lower.includes("recommend") || lower.includes("suggest") || lower.includes("should") || lower.includes("consider") || lower.includes("improve")) return "recommendations";
    if (lower.includes("trend") || lower.includes("growing") || lower.includes("declining") || lower.includes("increase") || lower.includes("decrease") || lower.includes("popular")) return "trends";
    if (lower.includes("engagement") || lower.includes("active") || lower.includes("interact") || lower.includes("retention")) return "engagement";
    if (lower.includes("particip") || lower.includes("attend") || lower.includes("registr") || lower.includes("rate") || lower.includes("ratio")) return "participation";
    return "general";
};

const CampusInsightsPanel = () => {
    const [aiInsights, setAiInsights] = useState(null);
    const [loadingAI, setLoadingAI] = useState(false);
    const [aiError, setAiError] = useState(null);
    const [visibleCards, setVisibleCards] = useState(0);

    const fetchInsights = async () => {
        setLoadingAI(true);
        setAiError(null);
        setAiInsights(null);
        setVisibleCards(0);
        try {
            const res = await getAIAnalyticsInsights();
            if (res.data?.success && res.data.insights) {
                setAiInsights(res.data.insights);
            } else {
                setAiError("Received unexpected response format.");
            }
        } catch (err) {
            console.error("AI Insights failed:", err);
            setAiError(err.response?.data?.message || "Failed to generate insights. Please try again.");
        } finally {
            setLoadingAI(false);
        }
    };

    // Stagger reveal cards
    useEffect(() => {
        if (!aiInsights) return;
        const allItems = [];
        if (aiInsights.summary) allItems.push(aiInsights.summary);
        if (Array.isArray(aiInsights.insights)) allItems.push(...aiInsights.insights);
        if (Array.isArray(aiInsights.recommendations)) allItems.push(...aiInsights.recommendations);
        if (allItems.length === 0) return;

        let count = 0;
        const timer = setInterval(() => {
            count += 1;
            setVisibleCards(count);
            if (count >= allItems.length + 1) clearInterval(timer);
        }, 120);
        return () => clearInterval(timer);
    }, [aiInsights]);

    // Parse insights into displayable cards
    const insightCards = useMemo(() => {
        if (!aiInsights) return [];
        const cards = [];

        // Summary card
        if (aiInsights.summary) {
            cards.push({ type: "summary", text: aiInsights.summary, category: "general" });
        }

        // Individual insights
        if (Array.isArray(aiInsights.insights)) {
            aiInsights.insights.forEach((item) => {
                const text = typeof item === "string" ? item : item.text || item.insight || JSON.stringify(item);
                cards.push({ type: "insight", text, category: classifyInsight(text) });
            });
        }

        // Recommendations
        if (Array.isArray(aiInsights.recommendations)) {
            aiInsights.recommendations.forEach((item) => {
                const text = typeof item === "string" ? item : item.text || item.recommendation || JSON.stringify(item);
                cards.push({ type: "recommendation", text, category: "recommendations" });
            });
        }

        // If the response is a flat string or doesn't match expected shape
        if (cards.length === 0 && typeof aiInsights === "string") {
            cards.push({ type: "insight", text: aiInsights, category: "general" });
        }

        return cards;
    }, [aiInsights]);

    return (
        <motion.div variants={fadeIn} initial="hidden" animate="visible" custom={7}>
            <GlassCard className="relative overflow-hidden">
                {/* Decorative glows */}
                <div className="absolute -top-24 -right-24 w-48 h-48 bg-purple-500/8 rounded-full blur-[80px] pointer-events-none" />
                <div className="absolute -bottom-16 -left-16 w-36 h-36 bg-primary-500/6 rounded-full blur-[60px] pointer-events-none" />

                <div className="relative p-8 sm:p-10">
                    {/* Header */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                        <div className="flex items-center gap-4">
                            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-500/20 to-violet-600/20 border border-purple-500/20 flex items-center justify-center text-purple-400 shrink-0">
                                {I.sparkles}
                            </div>
                            <div>
                                <div className="flex items-center gap-3">
                                    <h2 className="text-xl font-semibold text-white">Campus Insights & Trend Analyzer</h2>
                                    <span className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-purple-400 bg-purple-500/10 border border-purple-500/15 rounded-full">
                                        AI Powered
                                    </span>
                                </div>
                                <p className="text-sm text-surface-200/50 mt-1">
                                    Powered by Groq Llama 3.3 — Analyze real-time campus data and discover actionable patterns
                                </p>
                            </div>
                        </div>
                        <button
                            onClick={fetchInsights}
                            disabled={loadingAI}
                            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-500 hover:to-violet-500 rounded-xl transition-all duration-300 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-purple-500/20 hover:shadow-purple-500/30 hover:scale-[1.02] active:scale-[0.98]"
                        >
                            {loadingAI ? (
                                <>
                                    <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                    </svg>
                                    Analyzing Campus Data…
                                </>
                            ) : (
                                <>
                                    {I.sparkles}
                                    {insightCards.length > 0 ? "Regenerate Insights" : "Generate Insights"}
                                </>
                            )}
                        </button>
                    </div>

                    {/* Content Area */}
                    {!loadingAI && !aiInsights && !aiError && (
                        <div className="text-center py-16">
                            <div className="w-20 h-20 mx-auto mb-5 rounded-2xl bg-gradient-to-br from-purple-500/10 to-violet-500/10 border border-purple-500/15 flex items-center justify-center text-purple-400/60">
                                <svg className="w-9 h-9" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.455 2.456L21.75 6l-1.036.259a3.375 3.375 0 00-2.455 2.456z" />
                                </svg>
                            </div>
                            <p className="text-base font-medium text-surface-200/60 mb-2">Ready to analyze your campus</p>
                            <p className="text-sm text-surface-200/35 max-w-md mx-auto">
                                Click "Generate Insights" to analyze real-time platform data including events, clubs, attendance, and registrations using AI.
                            </p>
                        </div>
                    )}

                    {/* Loading Animation */}
                    {loadingAI && (
                        <div className="py-16 flex flex-col items-center">
                            <div className="relative w-16 h-16 mb-6">
                                <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-purple-500/20 to-violet-500/20 animate-pulse" />
                                <div className="absolute inset-0 flex items-center justify-center text-purple-400">
                                    {I.sparkles}
                                </div>
                                <div className="absolute -inset-2 rounded-2xl border border-purple-500/10 animate-ping" style={{ animationDuration: "2s" }} />
                            </div>
                            <p className="text-sm font-medium text-purple-300/80 mb-1">Analyzing campus data with AI…</p>
                            <p className="text-xs text-surface-200/30">Aggregating events, clubs, attendance & registration patterns</p>
                            <div className="flex items-center gap-1.5 mt-5">
                                {[0, 1, 2].map((i) => (
                                    <div
                                        key={i}
                                        className="w-2 h-2 rounded-full bg-purple-400/60"
                                        style={{ animation: `pulse 1.2s ease-in-out ${i * 0.2}s infinite` }}
                                    />
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Error State */}
                    {aiError && (
                        <div className="py-10 text-center">
                            <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400">
                                {I.x}
                            </div>
                            <p className="text-sm font-medium text-rose-400 mb-1">Analysis Failed</p>
                            <p className="text-xs text-surface-200/40 mb-5 max-w-sm mx-auto">{aiError}</p>
                            <button
                                onClick={fetchInsights}
                                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-white/[0.06] hover:bg-white/[0.10] border border-white/[0.08] rounded-lg transition-all cursor-pointer"
                            >
                                {I.sparkles} Try Again
                            </button>
                        </div>
                    )}

                    {/* Insights Display */}
                    {insightCards.length > 0 && !loadingAI && (
                        <div className="space-y-4">
                            {/* Category Legend */}
                            <div className="flex flex-wrap items-center gap-3 mb-2">
                                {["engagement", "trends", "participation", "recommendations", "general"].map((cat) => {
                                    const style = insightCategoryStyles[cat];
                                    return (
                                        <span key={cat} className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-medium capitalize rounded-full ${style.bg} ${style.color} border ${style.border}`}>
                                            {insightCategoryIcons[cat]}
                                            {cat}
                                        </span>
                                    );
                                })}
                            </div>

                            {/* Insight Cards */}
                            <div className="grid gap-3">
                                <AnimatePresence>
                                    {insightCards.map((card, idx) => {
                                        if (idx >= visibleCards) return null;
                                        const style = insightCategoryStyles[card.category] || insightCategoryStyles.general;
                                        const icon = insightCategoryIcons[card.category] || insightCategoryIcons.general;
                                        return (
                                            <motion.div
                                                key={idx}
                                                initial={{ opacity: 0, y: 12, scale: 0.97 }}
                                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                                transition={{ duration: 0.35, ease: "easeOut" }}
                                                className={`flex items-start gap-4 p-4 rounded-xl bg-gradient-to-r ${style.glow} border ${style.border} hover:bg-white/[0.03] transition-all duration-200`}
                                            >
                                                <div className={`w-9 h-9 rounded-lg ${style.bg} flex items-center justify-center ${style.color} shrink-0 mt-0.5`}>
                                                    {icon}
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center gap-2 mb-1">
                                                        <span className={`text-[10px] font-semibold uppercase tracking-wider ${style.color}`}>
                                                            {card.type === "summary" ? "Summary" : card.type === "recommendation" ? "Recommendation" : "Insight"}
                                                        </span>
                                                        <span className={`text-[9px] px-1.5 py-0.5 rounded-full capitalize ${style.bg} ${style.color} border ${style.border}`}>
                                                            {card.category}
                                                        </span>
                                                    </div>
                                                    <p className="text-sm text-surface-200/80 leading-relaxed">{card.text}</p>
                                                </div>
                                            </motion.div>
                                        );
                                    })}
                                </AnimatePresence>
                            </div>

                            {/* Footer */}
                            <div className="flex items-center justify-between pt-4 border-t border-white/[0.04]">
                                <div className="flex items-center gap-2 text-xs text-purple-400/40">
                                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                                    </svg>
                                    Generated from real-time platform data — Powered by Groq Llama 3.3
                                </div>
                                <span className="text-[10px] text-surface-200/25">{insightCards.length} insight{insightCards.length !== 1 ? "s" : ""} generated</span>
                            </div>
                        </div>
                    )}
                </div>
            </GlassCard>
        </motion.div>
    );
};

/* ═══════════════════════════════════════════════
   MAIN COMPONENT
═══════════════════════════════════════════════ */
const AdminDashboard = () => {
    const { user } = useAuth();

    /* ─── Data States ─── */
    const [dashboardStats, setDashboardStats] = useState(null);
    const [pendingEvents, setPendingEvents] = useState([]);
    const [pendingClubs, setPendingClubs] = useState([]);
    const [allUsers, setAllUsers] = useState([]);
    const [usersTotalByRole, setUsersTotalByRole] = useState({});
    const [clubs, setClubs] = useState([]);
    const [notifications, setNotifications] = useState([]);
    const [recentEvents, setRecentEvents] = useState([]);
    const [eventAnalytics, setEventAnalytics] = useState(null);

    /* ─── Loading States ─── */
    const [loadingStats, setLoadingStats] = useState(true);
    const [loadingPending, setLoadingPending] = useState(true);
    const [loadingPendingClubs, setLoadingPendingClubs] = useState(true);
    const [loadingUsers, setLoadingUsers] = useState(true);
    const [loadingClubs, setLoadingClubs] = useState(true);
    const [loadingNotifs, setLoadingNotifs] = useState(true);
    const [loadingRecent, setLoadingRecent] = useState(true);
    const [loadingEventAnalytics, setLoadingEventAnalytics] = useState(true);

    /* ─── Action States ─── */
    const [approving, setApproving] = useState({});
    const [rejecting, setRejecting] = useState({});
    const [approvingClubs, setApprovingClubs] = useState({});
    const [rejectingClubs, setRejectingClubs] = useState({});
    const [rejectModal, setRejectModal] = useState(null);
    const [rejectReason, setRejectReason] = useState("");

    /* ─── Tab States ─── */
    const [userTab, setUserTab] = useState("all");

    useEffect(() => {
        fetchDashboardStats();
        fetchPendingEvents();
        fetchPendingClubs();
        fetchUsers();
        fetchClubs();
        fetchNotifications();
        fetchRecentEvents();
        fetchEventAnalytics();
    }, []);

    const fetchEventAnalytics = async () => {
        try {
            setLoadingEventAnalytics(true);
            const res = await getAnalyticsEvents();
            if (res.data && res.data.success) {
                setEventAnalytics(res.data.analytics || null);
            }
        } catch (err) {
            console.error("Failed to fetch event analytics:", err);
        } finally {
            setLoadingEventAnalytics(false);
        }
    };

    const overallAvgRating = useMemo(() => {
        if (!eventAnalytics || !eventAnalytics.ratingsByCategory || eventAnalytics.ratingsByCategory.length === 0) return null;
        const totalCount = eventAnalytics.ratingsByCategory.reduce((sum, item) => sum + item.feedbackCount, 0);
        if (totalCount === 0) return null;
        const totalSum = eventAnalytics.ratingsByCategory.reduce((sum, item) => sum + (item.averageRating * item.feedbackCount), 0);
        return (totalSum / totalCount).toFixed(1);
    }, [eventAnalytics]);

    /* ─── Data Fetchers ─── */
    const fetchDashboardStats = async () => {
        try {
            const res = await getDashboardStats();
            setDashboardStats(res.data.dashboard);
        } catch (err) {
            console.error("Failed to fetch dashboard stats:", err);
        } finally {
            setLoadingStats(false);
        }
    };

    const fetchPendingEvents = async () => {
        try {
            const res = await getEvents({ status: "pending", limit: 10, sort: "-createdAt" });
            setPendingEvents(res.data.events || []);
        } catch (err) {
            console.error("Failed to fetch pending events:", err);
        } finally {
            setLoadingPending(false);
        }
    };

    const fetchPendingClubs = async () => {
        try {
            const res = await getClubs({ approvalStatus: "pending", limit: 20 });
            setPendingClubs(res.data.clubs || []);
        } catch (err) {
            console.error("Failed to fetch pending clubs:", err);
        } finally {
            setLoadingPendingClubs(false);
        }
    };

    const fetchUsers = async () => {
        try {
            const res = await getUsers({ limit: 100, sort: "-createdAt" });
            setAllUsers(res.data.users || []);
            // Build counts by role from the returned users (or from dashboard stats)
            const users = res.data.users || [];
            const counts = {};
            users.forEach((u) => {
                counts[u.role] = (counts[u.role] || 0) + 1;
            });
            setUsersTotalByRole(counts);
        } catch (err) {
            console.error("Failed to fetch users:", err);
        } finally {
            setLoadingUsers(false);
        }
    };

    const fetchClubs = async () => {
        try {
            const res = await getClubs({ limit: 50 });
            setClubs(res.data.clubs || []);
        } catch (err) {
            console.error("Failed to fetch clubs:", err);
        } finally {
            setLoadingClubs(false);
        }
    };

    const fetchNotifications = async () => {
        try {
            const res = await getNotifications({ limit: 8 });
            setNotifications(res.data.notifications || []);
        } catch (err) {
            console.error("Failed to fetch notifications:", err);
        } finally {
            setLoadingNotifs(false);
        }
    };

    const fetchRecentEvents = async () => {
        try {
            const res = await getEvents({ limit: 8, sort: "-createdAt" });
            setRecentEvents(res.data.events || []);
        } catch (err) {
            console.error("Failed to fetch recent events:", err);
        } finally {
            setLoadingRecent(false);
        }
    };

    /* ─── Actions ─── */
    const handleApprove = async (eventId) => {
        setApproving((prev) => ({ ...prev, [eventId]: true }));
        try {
            await approveEvent(eventId);
            setPendingEvents((prev) => prev.filter((e) => e._id !== eventId));
            // Refresh stats
            fetchDashboardStats();
        } catch (err) {
            console.error("Failed to approve event:", err);
        } finally {
            setApproving((prev) => ({ ...prev, [eventId]: false }));
        }
    };

    const handleReject = async (eventId) => {
        setRejecting((prev) => ({ ...prev, [eventId]: true }));
        try {
            await rejectEvent(eventId, { reason: rejectReason });
            setPendingEvents((prev) => prev.filter((e) => e._id !== eventId));
            setRejectModal(null);
            setRejectReason("");
            fetchDashboardStats();
        } catch (err) {
            console.error("Failed to reject event:", err);
        } finally {
            setRejecting((prev) => ({ ...prev, [eventId]: false }));
        }
    };

    const handleApproveClub = async (clubId) => {
        setApprovingClubs((prev) => ({ ...prev, [clubId]: true }));
        try {
            await approveClub(clubId);
            setPendingClubs((prev) => prev.filter((c) => c._id !== clubId));
            fetchDashboardStats();
        } catch (err) {
            console.error("Failed to approve club:", err);
            alert(err.response?.data?.message || "Failed to approve club.");
        } finally {
            setApprovingClubs((prev) => ({ ...prev, [clubId]: false }));
        }
    };

    const handleRejectClub = async (clubId) => {
        setRejectingClubs((prev) => ({ ...prev, [clubId]: true }));
        try {
            await rejectClub(clubId);
            setPendingClubs((prev) => prev.filter((c) => c._id !== clubId));
            fetchDashboardStats();
        } catch (err) {
            console.error("Failed to reject club:", err);
            alert(err.response?.data?.message || "Failed to reject club.");
        } finally {
            setRejectingClubs((prev) => ({ ...prev, [clubId]: false }));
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

    const handleMarkAllRead = async () => {
        try {
            await markAllNotificationsRead();
            setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
        } catch (err) {
            console.error("Failed to mark all read:", err);
        }
    };

    /* ─── Derived Data ─── */
    const overview = dashboardStats?.overview || {};
    const eventAttendanceBreakdown = dashboardStats?.eventAttendanceBreakdown || [];
    const pendingApprovals = dashboardStats?.pendingApprovals || {};
    const totalPending = (pendingApprovals.events || 0) + (pendingApprovals.clubs || 0);
    const usersByRoleFromStats = dashboardStats?.usersByRole || {};

    // Use dashboard stats for role counts if available, fallback to local count
    const studentCount = usersByRoleFromStats.student || usersTotalByRole.student || 0;
    const facultyCount = usersByRoleFromStats.faculty || usersTotalByRole.faculty || 0;
    const adminCount = usersByRoleFromStats.admin || usersTotalByRole.admin || 0;

    const filteredUsers = useMemo(() => {
        if (userTab === "all") return allUsers;
        if (userTab === "faculty") return allUsers.filter((u) => u.role === "faculty");
        return allUsers.filter((u) => u.role === userTab);
    }, [allUsers, userTab]);

    // Build recent activity from various data sources
    const activityFeed = useMemo(() => {
        const items = [];

        // Recent event submissions
        recentEvents.forEach((event) => {
            items.push({
                id: `event-${event._id}`,
                type: "event_submission",
                icon: I.calendar,
                iconColor: "text-primary-400 bg-primary-500/10",
                title: `${event.organizer?.name || "Someone"} submitted "${event.title}"`,
                time: event.createdAt,
                status: event.status,
            });
        });

        // Recent user registrations
        allUsers.slice(0, 5).forEach((u) => {
            items.push({
                id: `user-${u._id}`,
                type: "user_registration",
                icon: I.users,
                iconColor: "text-cyan-400 bg-cyan-500/10",
                title: `${u.name} joined as ${u.role}`,
                time: u.createdAt,
            });
        });

        // Sort by time, take latest 8
        items.sort((a, b) => new Date(b.time) - new Date(a.time));
        return items.slice(0, 8);
    }, [recentEvents, allUsers]);

    const unreadNotifCount = notifications.filter((n) => !n.isRead).length;

    return (
        <div className="max-w-[1400px] mx-auto space-y-8">

            {/* ─── 1. Welcome Section ─── */}
            <motion.div variants={fadeIn} initial="hidden" animate="visible" custom={0}>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-bold text-white">
                            Admin Console
                        </h1>
                        <p className="mt-1 text-surface-200/60 text-sm sm:text-base">
                            Welcome back, {user?.name?.split(" ")[0] || "Admin"} — Campus health at a glance
                        </p>
                    </div>
                    <div className="flex items-center gap-3">
                        {totalPending > 0 && (
                            <span className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-amber-400 bg-amber-500/10 border border-amber-500/20 rounded-full animate-pulse">
                                <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                                {totalPending} pending approval{totalPending !== 1 ? "s" : ""}
                            </span>
                        )}
                    </div>
                </div>
            </motion.div>

            {/* ─── 2. Overview Stats ─── */}
            <motion.div variants={fadeIn} initial="hidden" animate="visible" custom={1}>
                <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                    <OverviewStatCard
                        label="Total Users"
                        value={overview.totalUsers ?? "—"}
                        icon={<span className="text-cyan-400">{I.users}</span>}
                        iconBg="bg-cyan-500/15"
                        loading={loadingStats}
                    />
                    <OverviewStatCard
                        label="Total Events"
                        value={overview.totalEvents ?? "—"}
                        icon={<span className="text-primary-400">{I.calendar}</span>}
                        iconBg="bg-primary-500/15"
                        loading={loadingStats}
                    />
                    <OverviewStatCard
                        label="Active Clubs"
                        value={overview.totalClubs ?? "—"}
                        icon={<span className="text-accent-400">{I.club}</span>}
                        iconBg="bg-accent-500/15"
                        loading={loadingStats}
                    />
                    <OverviewStatCard
                        label="Pending Approvals"
                        value={dashboardStats ? totalPending : "—"}
                        icon={<span className="text-amber-400">{I.clock}</span>}
                        iconBg="bg-amber-500/15"
                        loading={loadingStats}
                    />
                    <OverviewStatCard
                        label="Total Check-ins"
                        value={loadingStats ? "—" : overview.totalAttendance ?? 0}
                        icon={<span className="text-accent-400">{I.check}</span>}
                        iconBg="bg-accent-500/15"
                        loading={loadingStats}
                    />
                </div>
            </motion.div>

            {/* ─── 3. Pending Event Approvals ─── */}
            <motion.div variants={fadeIn} initial="hidden" animate="visible" custom={2}>
                <GlassCard className="overflow-hidden">
                    <div className="p-6 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                            <h2 className="text-lg font-semibold text-white">Pending Event Approvals</h2>
                            {pendingEvents.length > 0 && (
                                <span className="w-6 h-6 flex items-center justify-center text-[10px] font-bold text-white bg-amber-500 rounded-full">
                                    {pendingEvents.length}
                                </span>
                            )}
                        </div>
                    </div>

                    {loadingPending ? (
                        <div className="px-6 pb-6 space-y-3">
                            {[1, 2, 3].map((i) => <Skeleton key={i} className="h-14" />)}
                        </div>
                    ) : pendingEvents.length === 0 ? (
                        <div className="text-center py-12 px-6">
                            <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-accent-500/10 flex items-center justify-center text-accent-400">
                                {I.check}
                            </div>
                            <p className="text-sm text-surface-200/50 font-medium">All caught up!</p>
                            <p className="text-xs text-surface-200/30 mt-1">No events pending approval</p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="border-t border-b border-white/[0.04]">
                                        <th className="text-left text-xs font-medium text-surface-200/40 uppercase tracking-wider px-6 py-3">Event</th>
                                        <th className="text-left text-xs font-medium text-surface-200/40 uppercase tracking-wider px-4 py-3 hidden md:table-cell">Organizer</th>
                                        <th className="text-left text-xs font-medium text-surface-200/40 uppercase tracking-wider px-4 py-3 hidden lg:table-cell">Date</th>
                                        <th className="text-left text-xs font-medium text-surface-200/40 uppercase tracking-wider px-4 py-3 hidden sm:table-cell">Category</th>
                                        <th className="text-right text-xs font-medium text-surface-200/40 uppercase tracking-wider px-6 py-3">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {pendingEvents.map((event) => (
                                        <tr key={event._id} className="border-b border-white/[0.03] hover:bg-white/[0.02] transition-colors">
                                            <td className="px-6 py-4">
                                                <p className="font-medium text-white truncate max-w-[200px] lg:max-w-[280px]">{event.title}</p>
                                                <p className="text-xs text-surface-200/40 mt-0.5">{event.club?.name || "Independent"}</p>
                                            </td>
                                            <td className="px-4 py-4 hidden md:table-cell">
                                                <div className="flex items-center gap-2">
                                                    <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-primary-500/20 to-accent-500/20 flex items-center justify-center text-[10px] font-bold text-primary-300 shrink-0">
                                                        {event.organizer?.name?.charAt(0)?.toUpperCase() || "?"}
                                                    </div>
                                                    <span className="text-surface-200/70 text-sm truncate max-w-[120px]">{event.organizer?.name || "Unknown"}</span>
                                                </div>
                                            </td>
                                            <td className="px-4 py-4 text-surface-200/60 hidden lg:table-cell whitespace-nowrap">
                                                {formatDateShort(event.date)}
                                            </td>
                                            <td className="px-4 py-4 hidden sm:table-cell">
                                                <span className="capitalize text-xs text-surface-200/50 px-2 py-0.5 bg-white/[0.04] border border-white/[0.06] rounded-full">
                                                    {event.category || "other"}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex items-center justify-end gap-2">
                                                    <button
                                                        onClick={() => handleApprove(event._id)}
                                                        disabled={approving[event._id]}
                                                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-accent-400 bg-accent-500/10 hover:bg-accent-500/20 border border-accent-500/20 rounded-lg transition-all duration-200 cursor-pointer disabled:opacity-50"
                                                    >
                                                        {I.check}
                                                        {approving[event._id] ? "..." : "Approve"}
                                                    </button>
                                                    <button
                                                        onClick={() => setRejectModal(event._id)}
                                                        disabled={rejecting[event._id]}
                                                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 rounded-lg transition-all duration-200 cursor-pointer disabled:opacity-50"
                                                    >
                                                        {I.x}
                                                        Reject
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

            {/* ─── 3.5. Pending Club Approvals ─── */}
            <motion.div variants={fadeIn} initial="hidden" animate="visible" custom={2.5}>
                <GlassCard className="overflow-hidden">
                    <div className="p-6 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                            <h2 className="text-lg font-semibold text-white">Pending Club Approvals</h2>
                            {pendingClubs.length > 0 && (
                                <span className="w-6 h-6 flex items-center justify-center text-[10px] font-bold text-white bg-amber-500 rounded-full">
                                    {pendingClubs.length}
                                </span>
                            )}
                        </div>
                    </div>

                    {loadingPendingClubs ? (
                        <div className="px-6 pb-6 space-y-3">
                            {[1, 2, 3].map((i) => <Skeleton key={i} className="h-14" />)}
                        </div>
                    ) : pendingClubs.length === 0 ? (
                        <div className="text-center py-12 px-6">
                            <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-accent-500/10 flex items-center justify-center text-accent-400">
                                {I.check}
                            </div>
                            <p className="text-sm text-surface-200/50 font-medium">All caught up!</p>
                            <p className="text-xs text-surface-200/30 mt-1">No clubs pending approval</p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="border-t border-b border-white/[0.04]">
                                        <th className="text-left text-xs font-medium text-surface-200/40 uppercase tracking-wider px-6 py-3">Club</th>
                                        <th className="text-left text-xs font-medium text-surface-200/40 uppercase tracking-wider px-4 py-3">Faculty Creator</th>
                                        <th className="text-left text-xs font-medium text-surface-200/40 uppercase tracking-wider px-4 py-3 hidden lg:table-cell">Category</th>
                                        <th className="text-left text-xs font-medium text-surface-200/40 uppercase tracking-wider px-4 py-3 hidden sm:table-cell">Creation Date</th>
                                        <th className="text-right text-xs font-medium text-surface-200/40 uppercase tracking-wider px-6 py-3">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {pendingClubs.map((club) => (
                                        <tr key={club._id} className="border-b border-white/[0.03] hover:bg-white/[0.02] transition-colors">
                                            <td className="px-6 py-4">
                                                <p className="font-medium text-white truncate max-w-[200px] lg:max-w-[280px]">{club.name}</p>
                                                <p className="text-xs text-surface-200/40 mt-0.5 line-clamp-1 max-w-[200px] lg:max-w-[280px]">{club.description || "No description"}</p>
                                            </td>
                                            <td className="px-4 py-4">
                                                <div className="flex items-center gap-2">
                                                    <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-primary-500/20 to-accent-500/20 flex items-center justify-center text-[10px] font-bold text-primary-300 shrink-0">
                                                        {club.advisor?.name?.charAt(0)?.toUpperCase() || "?"}
                                                    </div>
                                                    <span className="text-surface-200/70 text-sm truncate max-w-[120px]">{club.advisor?.name || "Unknown"}</span>
                                                </div>
                                            </td>
                                            <td className="px-4 py-4 hidden lg:table-cell">
                                                <span className="capitalize text-xs text-surface-200/50 px-2 py-0.5 bg-white/[0.04] border border-white/[0.06] rounded-full">
                                                    {club.category || "other"}
                                                </span>
                                            </td>
                                            <td className="px-4 py-4 text-surface-200/60 hidden sm:table-cell whitespace-nowrap">
                                                {formatDateShort(club.createdAt)}
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex items-center justify-end gap-2">
                                                    <button
                                                        onClick={() => handleApproveClub(club._id)}
                                                        disabled={approvingClubs[club._id]}
                                                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-accent-400 bg-accent-500/10 hover:bg-accent-500/20 border border-accent-500/20 rounded-lg transition-all duration-200 cursor-pointer disabled:opacity-50"
                                                    >
                                                        {I.check}
                                                        {approvingClubs[club._id] ? "..." : "Approve"}
                                                    </button>
                                                    <button
                                                        onClick={() => handleRejectClub(club._id)}
                                                        disabled={rejectingClubs[club._id]}
                                                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 rounded-lg transition-all duration-200 cursor-pointer disabled:opacity-50"
                                                    >
                                                        {I.x}
                                                        {rejectingClubs[club._id] ? "..." : "Reject"}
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

            {/* ─── Attendance Analytics ─── */}
            <motion.div variants={fadeIn} initial="hidden" animate="visible" custom={2.8}>
                <GlassCard className="p-6">
                    <div className="flex items-center gap-2 mb-5">
                        <div className="w-5 h-5 rounded bg-accent-500/20 flex items-center justify-center text-accent-400">
                            {I.check}
                        </div>
                        <h2 className="text-lg font-semibold text-white">Event Attendance Analytics</h2>
                    </div>

                    {loadingStats ? (
                        <div className="space-y-3">
                            {[1, 2, 3].map((i) => <Skeleton key={i} className="h-12" />)}
                        </div>
                    ) : eventAttendanceBreakdown.length === 0 ? (
                        <p className="text-xs text-surface-200/30 text-center py-8">No attendance records found.</p>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm text-left">
                                <thead>
                                    <tr className="border-b border-white/[0.04] text-surface-200/40 font-medium">
                                        <th className="px-4 py-3">Event Name</th>
                                        <th className="px-4 py-3">Organizer</th>
                                        <th className="px-4 py-3 text-center">Registrations</th>
                                        <th className="px-4 py-3 text-center">Present Students</th>
                                        <th className="px-4 py-3 text-right">Attendance Rate</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {eventAttendanceBreakdown.map((item) => (
                                        <tr key={item.eventId} className="border-b border-white/[0.03] hover:bg-white/[0.01]">
                                            <td className="px-4 py-3 font-medium text-white">
                                                <Link to={`/events/${item.eventId}`} className="hover:text-primary-300 transition-colors">
                                                    {item.title}
                                                </Link>
                                            </td>
                                            <td className="px-4 py-3 text-surface-200/60">{item.organizer}</td>
                                            <td className="px-4 py-3 text-center text-surface-200/70 font-semibold">{item.registered}</td>
                                            <td className="px-4 py-3 text-center text-surface-200/70 font-semibold">{item.present}</td>
                                            <td className="px-4 py-3 text-right">
                                                <div className="inline-flex items-center gap-2">
                                                    <span className="font-bold text-white">{item.attendancePercentage}%</span>
                                                    <div className="w-16 bg-white/10 rounded-full h-1.5 overflow-hidden">
                                                        <div 
                                                            className="bg-accent-500 h-full rounded-full" 
                                                            style={{ width: `${Math.min(item.attendancePercentage, 100)}%` }}
                                                        />
                                                    </div>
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

            {/* ─── Event Feedback Analytics ─── */}
            <motion.div variants={fadeIn} initial="hidden" animate="visible" custom={3.0}>
                <div className="grid md:grid-cols-3 gap-6">
                    <GlassCard className="p-6 md:col-span-3">
                        <div className="flex items-center gap-2 mb-5">
                            <div className="w-5 h-5 rounded bg-amber-500/20 flex items-center justify-center text-amber-400">
                                <svg className="w-4 h-4 fill-current" viewBox="0 0 20 20">
                                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                                </svg>
                            </div>
                            <h2 className="text-lg font-semibold text-white">Event Feedback Analytics</h2>
                        </div>
                        <div className="grid sm:grid-cols-4 gap-6 items-start">
                            {/* Summary Card */}
                            <div className="sm:col-span-1 bg-white/[0.02] border border-white/[0.04] rounded-xl p-5 text-center flex flex-col justify-center h-full">
                                <p className="text-surface-200/40 text-xs font-medium uppercase tracking-wider mb-2">Overall Platform Rating</p>
                                <p className="text-4xl font-extrabold text-amber-400">{loadingEventAnalytics ? "—" : overallAvgRating ? `${overallAvgRating} / 5.0` : "No ratings"}</p>
                                {overallAvgRating && (
                                    <div className="flex justify-center mt-2">
                                        {[1, 2, 3, 4, 5].map((star) => (
                                            <svg
                                                key={star}
                                                className={`w-4 h-4 ${
                                                    star <= Math.round(parseFloat(overallAvgRating))
                                                        ? "text-amber-400 fill-current"
                                                        : "text-white/10"
                                                }`}
                                                viewBox="0 0 20 20"
                                            >
                                                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                                            </svg>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* Category Breakdown Table */}
                            <div className="sm:col-span-3 bg-white/[0.01] border border-white/[0.04] rounded-xl overflow-hidden">
                                {loadingEventAnalytics ? (
                                    <div className="p-4 space-y-2">
                                        <Skeleton className="h-8 w-full" />
                                        <Skeleton className="h-8 w-full" />
                                    </div>
                                ) : !eventAnalytics || !eventAnalytics.ratingsByCategory || eventAnalytics.ratingsByCategory.length === 0 ? (
                                    <p className="text-xs text-surface-200/30 text-center py-8">No feedback data recorded yet.</p>
                                ) : (
                                    <table className="w-full text-xs sm:text-sm text-left">
                                        <thead>
                                            <tr className="border-b border-white/[0.04] text-surface-200/40 font-medium">
                                                <th className="px-4 py-2">Category</th>
                                                <th className="px-4 py-2 text-center">Average Rating</th>
                                                <th className="px-4 py-2 text-right">Feedback Count</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {eventAnalytics.ratingsByCategory.map((item) => (
                                                <tr key={item.category} className="border-b border-white/[0.03] hover:bg-white/[0.01]">
                                                    <td className="px-4 py-2.5 font-medium text-white capitalize">{item.category}</td>
                                                    <td className="px-4 py-2.5 text-center">
                                                        <div className="inline-flex items-center gap-1.5 justify-center">
                                                            <svg className="w-3.5 h-3.5 text-amber-400 fill-current" viewBox="0 0 20 20">
                                                                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                                                            </svg>
                                                            <span className="font-bold text-white">{item.averageRating.toFixed(1)}</span>
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-2.5 text-right text-surface-200/60 font-semibold">{item.feedbackCount}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                )}
                            </div>
                        </div>
                    </GlassCard>
                </div>
            </motion.div>

            {/* ─── Reject Modal ─── */}
            <AnimatePresence>
                {rejectModal && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
                        onClick={() => setRejectModal(null)}
                    >
                        <motion.div
                            initial={{ scale: 0.95, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.95, opacity: 0 }}
                            className="bg-surface-900 border border-white/[0.08] rounded-2xl p-6 w-full max-w-md shadow-2xl"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <h3 className="text-lg font-semibold text-white mb-2">Reject Event</h3>
                            <p className="text-sm text-surface-200/50 mb-4">Provide a reason for rejection (optional):</p>
                            <textarea
                                value={rejectReason}
                                onChange={(e) => setRejectReason(e.target.value)}
                                placeholder="Enter rejection reason..."
                                className="w-full px-4 py-3 bg-white/[0.04] border border-white/[0.08] rounded-xl text-sm text-white placeholder-surface-200/30 focus:outline-none focus:border-primary-500/40 resize-none h-24"
                            />
                            <div className="flex items-center justify-end gap-3 mt-4">
                                <button
                                    onClick={() => { setRejectModal(null); setRejectReason(""); }}
                                    className="px-4 py-2 text-xs font-medium text-surface-200/60 hover:text-white bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.06] rounded-lg transition-all cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={() => handleReject(rejectModal)}
                                    disabled={rejecting[rejectModal]}
                                    className="px-4 py-2 text-xs font-medium text-white bg-rose-600 hover:bg-rose-500 rounded-lg transition-all cursor-pointer disabled:opacity-50"
                                >
                                    {rejecting[rejectModal] ? "Rejecting..." : "Reject Event"}
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* ─── 4 & 5. User Management + Club Management ─── */}
            <div className="grid lg:grid-cols-2 gap-6">
                {/* User Management */}
                <motion.div variants={fadeIn} initial="hidden" animate="visible" custom={3}>
                    <GlassCard className="p-6 h-full">
                        <div className="flex items-center justify-between mb-5">
                            <h2 className="text-lg font-semibold text-white">User Management</h2>
                        </div>

                        {/* Role tabs */}
                        <div className="flex items-center gap-2 mb-5">
                            {[
                                { key: "all", label: "All", count: allUsers.length },
                                { key: "student", label: "Students", count: studentCount },
                                { key: "faculty", label: "Faculty", count: facultyCount },
                                { key: "admin", label: "Admins", count: adminCount },
                            ].map((tab) => (
                                <button
                                    key={tab.key}
                                    onClick={() => setUserTab(tab.key)}
                                    className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-all duration-200 cursor-pointer ${
                                        userTab === tab.key
                                            ? "bg-primary-500/15 text-primary-400 border border-primary-500/20"
                                            : "text-surface-200/40 hover:text-surface-200/70 border border-transparent hover:bg-white/[0.04]"
                                    }`}
                                >
                                    {tab.label}
                                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                                        userTab === tab.key ? "bg-primary-500/20 text-primary-300" : "bg-white/[0.06] text-surface-200/30"
                                    }`}>
                                        {loadingStats ? "–" : tab.count}
                                    </span>
                                </button>
                            ))}
                        </div>

                        {loadingUsers ? (
                            <div className="space-y-3">
                                {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-14" />)}
                            </div>
                        ) : filteredUsers.length === 0 ? (
                            <div className="text-center py-8">
                                <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-surface-800 flex items-center justify-center text-surface-200/30">
                                    {I.users}
                                </div>
                                <p className="text-sm text-surface-200/40">No users found</p>
                            </div>
                        ) : (
                            <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
                                {filteredUsers.slice(0, 10).map((u) => {
                                    const roleColors = {
                                        student: "text-cyan-400 bg-cyan-500/10 border-cyan-500/20",
                                        faculty: "text-amber-400 bg-amber-500/10 border-amber-500/20",
                                        admin: "text-rose-400 bg-rose-500/10 border-rose-500/20",
                                    };
                                    return (
                                        <div
                                            key={u._id}
                                            className="flex items-center justify-between p-3.5 rounded-xl bg-white/[0.02] hover:bg-white/[0.04] border border-white/[0.04] hover:border-white/[0.08] transition-all duration-200"
                                        >
                                            <div className="flex items-center gap-3 min-w-0">
                                                <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-primary-500/20 to-accent-500/20 flex items-center justify-center text-xs font-bold text-primary-300 shrink-0">
                                                    {u.name?.charAt(0)?.toUpperCase() || "?"}
                                                </div>
                                                <div className="min-w-0">
                                                    <p className="text-sm font-medium text-white truncate">{u.name}</p>
                                                    <p className="text-xs text-surface-200/40 truncate">{u.email}</p>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2 shrink-0 ml-3">
                                                <span className={`px-2 py-0.5 text-[10px] font-medium capitalize rounded-full border ${roleColors[u.role] || roleColors.student}`}>
                                                    {u.role}
                                                </span>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </GlassCard>
                </motion.div>

                {/* Club Management */}
                <motion.div variants={fadeIn} initial="hidden" animate="visible" custom={4}>
                    <GlassCard className="p-6 h-full">
                        <div className="flex items-center justify-between mb-5">
                            <h2 className="text-lg font-semibold text-white">Club Management</h2>
                            {!loadingClubs && clubs.length > 0 && (
                                <span className="text-xs text-surface-200/40">{clubs.length} active</span>
                            )}
                        </div>

                        {loadingClubs ? (
                            <div className="space-y-3">
                                {[1, 2, 3].map((i) => <Skeleton key={i} className="h-14" />)}
                            </div>
                        ) : clubs.length === 0 ? (
                            <div className="text-center py-8">
                                <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-surface-800 flex items-center justify-center text-surface-200/30">
                                    {I.club}
                                </div>
                                <p className="text-sm text-surface-200/40">No active clubs</p>
                            </div>
                        ) : (
                            <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
                                {clubs.map((club) => {
                                    const cat = club.category || "other";
                                    const avatarColor = categoryAvatarColors[cat] || categoryAvatarColors.other;
                                    const memberCount = Array.isArray(club.members) ? club.members.length : 0;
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
                                                <span className="text-xs text-surface-200/30">
                                                    {memberCount} member{memberCount !== 1 ? "s" : ""}
                                                </span>
                                                <span className="inline-flex items-center px-2 py-0.5 text-[10px] font-medium rounded-full border border-accent-500/20 bg-accent-500/10 text-accent-400">
                                                    Active
                                                </span>
                                            </div>
                                        </Link>
                                    );
                                })}
                            </div>
                        )}
                    </GlassCard>
                </motion.div>
            </div>

            {/* ─── 6 & 7. Recent Activity Feed + Notifications ─── */}
            <div className="grid lg:grid-cols-2 gap-6">
                {/* Recent Activity Feed */}
                <motion.div variants={fadeIn} initial="hidden" animate="visible" custom={5}>
                    <GlassCard className="p-6 h-full">
                        <div className="flex items-center justify-between mb-5">
                            <div className="flex items-center gap-2">
                                <div className="w-5 h-5 rounded bg-primary-500/20 flex items-center justify-center text-primary-400">
                                    {I.activity}
                                </div>
                                <h2 className="text-lg font-semibold text-white">Recent Activity</h2>
                            </div>
                        </div>

                        {(loadingRecent && loadingUsers) ? (
                            <div className="space-y-3">
                                {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-14" />)}
                            </div>
                        ) : activityFeed.length === 0 ? (
                            <div className="text-center py-8">
                                <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-surface-800 flex items-center justify-center text-surface-200/30">
                                    {I.activity}
                                </div>
                                <p className="text-sm text-surface-200/40">No recent activity</p>
                            </div>
                        ) : (
                            <div className="space-y-2 max-h-[400px] overflow-y-auto pr-1">
                                {activityFeed.map((item) => (
                                    <div
                                        key={item.id}
                                        className="flex items-start gap-3 p-3.5 rounded-xl bg-white/[0.02] border border-white/[0.04] transition-all duration-200"
                                    >
                                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${item.iconColor}`}>
                                            {item.icon}
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <p className="text-sm font-medium text-white/90 line-clamp-2">{item.title}</p>
                                            <div className="flex items-center gap-2 mt-1">
                                                <p className="text-[10px] text-surface-200/30">{timeAgo(item.time)}</p>
                                                {item.status && <StatusBadge status={item.status} />}
                                            </div>
                                        </div>
                                    </div>
                                ))}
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
                                {unreadNotifCount > 0 && (
                                    <span className="w-5 h-5 flex items-center justify-center text-[10px] font-bold text-white bg-primary-500 rounded-full">
                                        {unreadNotifCount}
                                    </span>
                                )}
                            </div>
                            {unreadNotifCount > 0 && (
                                <button
                                    onClick={handleMarkAllRead}
                                    className="text-xs font-medium text-primary-400 hover:text-primary-300 transition-colors cursor-pointer"
                                >
                                    Mark all read
                                </button>
                            )}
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
                            <div className="space-y-2 max-h-[400px] overflow-y-auto pr-1">
                                {notifications.map((notif) => {
                                    const typeIcon = {
                                        event_approved: I.check,
                                        event_rejected: I.x,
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

            {/* ─── 8. AI Campus Insights & Trend Analyzer ─── */}
            <CampusInsightsPanel />
        </div>
    );
};

export default AdminDashboard;
