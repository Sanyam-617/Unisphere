import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { motion, useInView } from "framer-motion";
import Navbar from "../components/Navbar/Navbar";
import Footer from "../components/Footer/Footer";
import { getUpcomingEvents, getClubs } from "../api";

/* ─── Animation Helpers ─── */
const fadeUp = {
    hidden: { opacity: 0, y: 40 },
    visible: (i = 0) => ({
        opacity: 1,
        y: 0,
        transition: { duration: 0.6, delay: i * 0.1, ease: "easeOut" },
    }),
};

const scaleIn = {
    hidden: { opacity: 0, scale: 0.95 },
    visible: (i = 0) => ({
        opacity: 1,
        scale: 1,
        transition: { duration: 0.5, delay: i * 0.1, ease: "easeOut" },
    }),
};

const staggerContainer = {
    hidden: {},
    visible: {
        transition: { staggerChildren: 0.08 },
    },
};

/* ─── Section Wrapper with Scroll Reveal ─── */
const Section = ({ children, className = "", id }) => {
    const ref = useRef(null);
    const isInView = useInView(ref, { once: true, margin: "-80px" });
    return (
        <section
            ref={ref}
            id={id}
            className={className}
            style={{
                opacity: isInView ? 1 : 0,
                transform: isInView ? "translateY(0)" : "translateY(30px)",
                transition: "all 0.7s cubic-bezier(0.17, 0.55, 0.55, 1)",
            }}
        >
            {children}
        </section>
    );
};

/* ─── Section Header Component ─── */
const SectionHeader = ({ label, labelColor = "text-primary-400", title, titleMuted, description, align = "center" }) => {
    const alignClass = align === "left" ? "text-left" : "text-center mx-auto";
    return (
        <div className={`max-w-2xl ${alignClass} mb-16`}>
            <motion.span
                variants={fadeUp}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                className={`${labelColor} text-sm font-semibold uppercase tracking-widest`}
            >
                {label}
            </motion.span>
            <motion.h2
                variants={fadeUp}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                custom={1}
                className="mt-4 text-3xl sm:text-4xl lg:text-5xl font-bold text-white leading-tight"
            >
                {title}{" "}
                {titleMuted && (
                    <span className="text-surface-200/50">{titleMuted}</span>
                )}
            </motion.h2>
            {description && (
                <motion.p
                    variants={fadeUp}
                    initial="hidden"
                    whileInView="visible"
                    viewport={{ once: true }}
                    custom={2}
                    className="mt-5 text-base sm:text-lg text-surface-200/60 leading-relaxed"
                >
                    {description}
                </motion.p>
            )}
        </div>
    );
};

/* ─── Icons (inline SVGs) ─── */
const icons = {
    calendar: (
        <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
        </svg>
    ),
    users: (
        <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198l.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 016 18.719m12 0a5.971 5.971 0 00-.941-3.197m0 0A5.995 5.995 0 0012 12.75a5.995 5.995 0 00-5.058 2.772m0 0a3 3 0 00-4.681 2.72 8.986 8.986 0 003.74.477m.94-3.197a5.971 5.971 0 00-.94 3.197M15 6.75a3 3 0 11-6 0 3 3 0 016 0zm6 3a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0zm-13.5 0a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" />
        </svg>
    ),
    globe: (
        <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 017.843 4.582M12 3a8.997 8.997 0 00-7.843 4.582m15.686 0A11.953 11.953 0 0112 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0121 12c0 .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0112 16.5a17.92 17.92 0 01-8.716-2.247m0 0A9.015 9.015 0 003 12c0-1.605.42-3.113 1.157-4.418" />
        </svg>
    ),
    bell: (
        <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
        </svg>
    ),
    sparkles: (
        <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.455 2.456L21.75 6l-1.036.259a3.375 3.375 0 00-2.455 2.456zM16.894 20.567L16.5 21.75l-.394-1.183a2.25 2.25 0 00-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 001.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 001.423 1.423l1.183.394-1.183.394a2.25 2.25 0 00-1.423 1.423z" />
        </svg>
    ),
    chartBar: (
        <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
        </svg>
    ),
    compass: (
        <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 2.25c-5.385 0-9.75 4.365-9.75 9.75s4.365 9.75 9.75 9.75 9.75-4.365 9.75-9.75S17.385 2.25 12 2.25zM15.75 15.75l-3-1.5-3 1.5 1.5-3-1.5-3 3 1.5 3-1.5-1.5 3 1.5 3z" />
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
            <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
        </svg>
    ),
    members: (
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
        </svg>
    ),
    calendarSmall: (
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
        </svg>
    ),
};

const categoryColors = {
    technical: "from-blue-500/20 to-cyan-500/20 text-cyan-400 border-cyan-500/20",
    cultural: "from-pink-500/20 to-rose-500/20 text-rose-400 border-rose-500/20",
    academic: "from-amber-500/20 to-yellow-500/20 text-amber-400 border-amber-500/20",
    sports: "from-green-500/20 to-emerald-500/20 text-emerald-400 border-emerald-500/20",
    social: "from-violet-500/20 to-purple-500/20 text-purple-400 border-purple-500/20",
    other: "from-surface-500/20 to-surface-500/20 text-surface-400 border-surface-500/20",
};

const categoryBadgeColors = {
    technical: "bg-cyan-500/10 text-cyan-400 border border-cyan-500/20",
    cultural: "bg-rose-500/10 text-rose-400 border border-rose-500/20",
    academic: "bg-amber-500/10 text-amber-400 border border-amber-500/20",
    sports: "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20",
};

/* ─── Helper Functions ─── */
const formatDate = (dateStr) => {
    if (!dateStr) return "";
    const d = new Date(dateStr);
    return d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
    });
};

const formatTime = (timeStr) => {
    if (!timeStr) return "";
    const [h, m] = timeStr.split(":");
    const hour = parseInt(h);
    const ampm = hour >= 12 ? "PM" : "AM";
    return `${hour > 12 ? hour - 12 : hour || 12}:${m} ${ampm}`;
};

/* ─── Main Component ─── */
const LandingPage = () => {
    const [upcomingEvents, setUpcomingEvents] = useState([]);
    const [popularClubs, setPopularClubs] = useState([]);
    const [loadingEvents, setLoadingEvents] = useState(true);
    const [loadingClubs, setLoadingClubs] = useState(true);

    useEffect(() => {
        const fetchLandingData = async () => {
            try {
                const eventsRes = await getUpcomingEvents({ limit: 4 });
                if (eventsRes.data && eventsRes.data.success) {
                    setUpcomingEvents(eventsRes.data.events || []);
                }
            } catch (err) {
                console.error("Error fetching landing page events:", err);
            } finally {
                setLoadingEvents(false);
            }

            try {
                const clubsRes = await getClubs({ limit: 6, isApproved: "true" });
                if (clubsRes.data && clubsRes.data.success) {
                    setPopularClubs(clubsRes.data.clubs || []);
                }
            } catch (err) {
                console.error("Error fetching landing page clubs:", err);
            } finally {
                setLoadingClubs(false);
            }
        };

        fetchLandingData();
    }, []);

    return (
        <div className="min-h-screen bg-surface-950 overflow-x-hidden" id="home">
            <Navbar />

            {/* ═══════════════════════════════════════════
                HERO SECTION
            ═══════════════════════════════════════════ */}
            <section className="relative min-h-screen flex items-center justify-center pt-20 overflow-hidden">
                {/* Background Effects */}
                <div className="absolute inset-0 pointer-events-none">
                    {/* Gradient orbs */}
                    <div className="absolute top-1/4 -left-32 w-96 h-96 bg-primary-600/20 rounded-full blur-[128px] animate-pulse" />
                    <div className="absolute bottom-1/4 -right-32 w-96 h-96 bg-accent-500/15 rounded-full blur-[128px] animate-pulse" style={{ animationDelay: "2s" }} />
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-primary-500/5 rounded-full blur-[100px]" />

                    {/* Grid pattern */}
                    <div
                        className="absolute inset-0 opacity-[0.03]"
                        style={{
                            backgroundImage: `linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)`,
                            backgroundSize: "60px 60px",
                        }}
                    />
                </div>

                <div className="relative w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
                    <div className="text-center max-w-4xl mx-auto">
                        {/* Badge */}
                        <motion.div
                            variants={fadeUp}
                            initial="hidden"
                            animate="visible"
                            custom={0}
                            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary-500/10 border border-primary-500/20 text-primary-300 text-sm font-medium mb-8"
                        >
                            <span className="w-2 h-2 rounded-full bg-accent-400 animate-pulse" />
                            Smart Campus Platform
                        </motion.div>

                        {/* Headline */}
                        <motion.h1
                            variants={fadeUp}
                            initial="hidden"
                            animate="visible"
                            custom={1}
                            className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-extrabold text-white leading-[1.15] tracking-tight"
                        >
                            Discover Campus
                            <br />
                            <span className="bg-gradient-to-r from-primary-400 via-primary-300 to-accent-400 bg-clip-text text-transparent">
                                Events & Connect
                            </span>
                            <br />
                            With Clubs
                        </motion.h1>

                        {/* Subtext */}
                        <motion.p
                            variants={fadeUp}
                            initial="hidden"
                            animate="visible"
                            custom={2}
                            className="mt-8 text-lg sm:text-xl text-surface-200/70 max-w-2xl mx-auto leading-relaxed"
                        >
                            Your one-stop platform to explore events, join clubs,
                            register for workshops, and stay connected with
                            everything happening on campus.
                        </motion.p>

                        {/* CTAs */}
                        <motion.div
                            variants={fadeUp}
                            initial="hidden"
                            animate="visible"
                            custom={3}
                            className="flex flex-col sm:flex-row items-center justify-center gap-4 mt-10"
                        >
                            <Link
                                to="/events"
                                className="group px-8 py-4 bg-primary-600 hover:bg-primary-500 text-white font-semibold rounded-2xl transition-all duration-300 shadow-2xl shadow-primary-500/25 hover:shadow-primary-500/40 hover:-translate-y-0.5 flex items-center gap-2"
                            >
                                Explore Events
                                <span className="group-hover:translate-x-1 transition-transform">
                                    {icons.arrow}
                                </span>
                            </Link>
                            <Link
                                to="/register"
                                className="px-8 py-4 bg-white/5 hover:bg-white/10 text-white font-semibold rounded-2xl border border-white/10 hover:border-white/20 transition-all duration-300 hover:-translate-y-0.5 backdrop-blur-sm"
                            >
                                Join Now — It&apos;s Free
                            </Link>
                        </motion.div>

                        {/* Trust indicators */}
                        <motion.div
                            variants={fadeUp}
                            initial="hidden"
                            animate="visible"
                            custom={4}
                            className="mt-16 flex items-center justify-center gap-8 text-surface-200/40 text-sm"
                        >
                            <div className="flex items-center gap-2">
                                <div className="flex -space-x-2">
                                    {[
                                        "bg-primary-500",
                                        "bg-accent-500",
                                        "bg-pink-500",
                                        "bg-amber-500",
                                    ].map((bg, i) => (
                                        <div
                                            key={i}
                                            className={`w-7 h-7 rounded-full ${bg} border-2 border-surface-950 flex items-center justify-center text-[10px] font-bold text-white`}
                                        >
                                            {["S", "A", "R", "M"][i]}
                                        </div>
                                    ))}
                                </div>
                                <span>150+ Active Students</span>
                            </div>
                            <span className="hidden sm:inline text-surface-200/20">
                                |
                            </span>
                            <span className="hidden sm:inline">
                                ⭐ Trusted by 25+ Clubs
                            </span>
                        </motion.div>
                    </div>
                </div>

                {/* Scroll indicator */}
                <motion.div
                    animate={{ y: [0, 8, 0] }}
                    transition={{ duration: 2, repeat: Infinity }}
                    className="absolute bottom-10 left-1/2 -translate-x-1/2"
                >
                    <div className="w-6 h-10 rounded-full border-2 border-white/20 flex items-start justify-center p-1.5">
                        <div className="w-1.5 h-3 bg-white/40 rounded-full" />
                    </div>
                </motion.div>
            </section>

            {/* ═══════════════════════════════════════════
                PLATFORM FEATURES
            ═══════════════════════════════════════════ */}
            <Section id="features" className="py-24 sm:py-32 relative">
                <div className="absolute inset-0 bg-gradient-to-b from-transparent via-primary-500/[0.02] to-transparent pointer-events-none" />
                <div className="relative w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <SectionHeader
                        label="Why UniSphere"
                        title="Everything you need,"
                        titleMuted="one platform"
                    />

                    <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
                        {[
                            {
                                icon: icons.calendar,
                                title: "Event Registration",
                                desc: "Browse and register for events with a single click. Get QR passes instantly.",
                                gradient: "from-blue-500 to-cyan-500",
                            },
                            {
                                icon: icons.users,
                                title: "Club Discovery",
                                desc: "Explore campus clubs, join communities, and connect with like-minded peers.",
                                gradient: "from-purple-500 to-pink-500",
                            },
                            {
                                icon: icons.globe,
                                title: "Student Networking",
                                desc: "Build meaningful connections across departments, years, and interests.",
                                gradient: "from-amber-500 to-orange-500",
                            },
                            {
                                icon: icons.bell,
                                title: "Real-time Notifications",
                                desc: "Stay updated with event approvals, reminders, and club announcements.",
                                gradient: "from-green-500 to-emerald-500",
                            },
                        ].map((feat, i) => (
                            <motion.div
                                key={feat.title}
                                variants={scaleIn}
                                initial="hidden"
                                whileInView="visible"
                                viewport={{ once: true }}
                                custom={i}
                                className="group relative bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.06] hover:border-white/[0.12] rounded-2xl p-7 transition-all duration-300 hover:-translate-y-1 flex flex-col"
                            >
                                <div
                                    className={`w-12 h-12 rounded-xl bg-gradient-to-br ${feat.gradient} flex items-center justify-center text-white mb-5 shadow-lg group-hover:scale-110 transition-transform duration-300`}
                                >
                                    {feat.icon}
                                </div>
                                <h3 className="text-lg font-semibold text-white mb-2">
                                    {feat.title}
                                </h3>
                                <p className="text-sm text-surface-200/60 leading-relaxed flex-1">
                                    {feat.desc}
                                </p>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </Section>

            {/* ═══════════════════════════════════════════
                STATISTICS
            ═══════════════════════════════════════════ */}
            <Section className="py-20 sm:py-24">
                <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="relative rounded-3xl bg-gradient-to-br from-primary-600/10 via-surface-900 to-accent-500/10 border border-white/[0.06] p-10 sm:p-16 overflow-hidden">
                        {/* Background glow */}
                        <div className="absolute top-0 right-0 w-72 h-72 bg-primary-500/10 rounded-full blur-[100px] pointer-events-none" />
                        <div className="absolute bottom-0 left-0 w-72 h-72 bg-accent-500/10 rounded-full blur-[100px] pointer-events-none" />

                        <div className="relative grid grid-cols-2 sm:grid-cols-4 gap-8 sm:gap-10 text-center">
                            {[
                                { number: "150+", label: "Active Students", color: "text-primary-400" },
                                { number: "25+", label: "Campus Clubs", color: "text-accent-400" },
                                { number: "50+", label: "Events Hosted", color: "text-pink-400" },
                                { number: "500+", label: "Registrations", color: "text-amber-400" },
                            ].map((stat, i) => (
                                <motion.div
                                    key={stat.label}
                                    variants={fadeUp}
                                    initial="hidden"
                                    whileInView="visible"
                                    viewport={{ once: true }}
                                    custom={i}
                                >
                                    <div className={`text-4xl sm:text-5xl lg:text-6xl font-extrabold ${stat.color} mb-2`}>
                                        {stat.number}
                                    </div>
                                    <div className="text-sm sm:text-base text-surface-200/60 font-medium">
                                        {stat.label}
                                    </div>
                                </motion.div>
                            ))}
                        </div>
                    </div>
                </div>
            </Section>

            {/* ═══════════════════════════════════════════
                UPCOMING EVENTS
            ═══════════════════════════════════════════ */}
            <Section id="events" className="py-24 sm:py-32">
                <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-14 gap-4">
                        <div>
                            <SectionHeader
                                label="Don't Miss Out"
                                title="Upcoming Events"
                                align="left"
                            />
                        </div>
                        <Link
                            to="/events"
                            className="group flex items-center gap-2 text-sm font-medium text-primary-400 hover:text-primary-300 transition-colors shrink-0 mb-16"
                        >
                            View all events
                            <span className="group-hover:translate-x-1 transition-transform">
                                {icons.arrow}
                            </span>
                        </Link>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                        {loadingEvents ? (
                            /* Skeletons */
                            [1, 2, 3, 4].map((i) => (
                                <div key={i} className="animate-pulse bg-white/[0.02] border border-white/[0.04] rounded-2xl p-6 flex flex-col h-[280px]">
                                    <div className="h-4 w-20 bg-white/[0.04] rounded mb-4" />
                                    <div className="h-6 w-3/4 bg-white/[0.04] rounded mb-3" />
                                    <div className="h-3 w-1/2 bg-white/[0.04] rounded mb-2" />
                                    <div className="h-3 w-2/3 bg-white/[0.04] rounded mb-2" />
                                    <div className="mt-auto h-8 w-full bg-white/[0.04] rounded-xl" />
                                </div>
                            ))
                        ) : upcomingEvents.length === 0 ? (
                            <div className="col-span-full text-center py-12 text-surface-200/40 text-sm">
                                No upcoming events found.
                            </div>
                        ) : (
                            upcomingEvents.map((event, i) => (
                                <motion.div
                                    key={event._id}
                                    variants={scaleIn}
                                    initial="hidden"
                                    whileInView="visible"
                                    viewport={{ once: true }}
                                    custom={i}
                                    className="group relative bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.06] hover:border-white/[0.12] rounded-2xl overflow-hidden transition-all duration-300 hover:-translate-y-1 flex flex-col"
                                >
                                    {/* Top gradient bar */}
                                    <div className={`h-1 bg-gradient-to-r ${categoryColors[event.category]?.split(" ").slice(0, 2).join(" ") || "from-primary-500 to-primary-400"}`} />

                                    <div className="p-6 flex flex-col flex-1 justify-between min-h-0">
                                        <div className="space-y-3">
                                            {/* Badge */}
                                            <span className={`inline-block w-fit px-3 py-1 rounded-full text-[10px] font-medium border uppercase tracking-wider ${categoryBadgeColors[event.category] || "bg-surface-700 text-surface-200 border-white/10"} mb-1`}>
                                                {event.category}
                                            </span>

                                            <h3 className="text-base font-semibold text-white mb-3 line-clamp-2 leading-snug group-hover:text-primary-300 transition-colors">
                                                {event.title}
                                            </h3>

                                            <div className="space-y-2 text-sm text-surface-200/60">
                                                <div className="flex items-center gap-2">
                                                    {icons.clock}
                                                    <span>{formatDate(event.date)}{event.startTime ? ` · ${formatTime(event.startTime)}` : ""}</span>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    {icons.pin}
                                                    <span className="truncate">{event.venue || "TBD"}</span>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Progress bar and metadata */}
                                        <div className="mt-6">
                                            <div className="flex justify-between text-xs text-surface-200/40 mb-1.5">
                                                <span>{event.registrationCount || 0} registered</span>
                                                {event.capacity > 0 && <span>{event.capacity} spots</span>}
                                            </div>
                                            {event.capacity > 0 && (
                                                <div className="h-1.5 bg-white/[0.06] rounded-full overflow-hidden mb-4">
                                                    <div
                                                        className="h-full bg-gradient-to-r from-primary-500 to-accent-500 rounded-full transition-all duration-500"
                                                        style={{ width: `${Math.min(100, ((event.registrationCount || 0) / event.capacity) * 100)}%` }}
                                                    />
                                                </div>
                                            )}

                                            <div className="pt-4 border-t border-white/[0.06] flex items-center justify-between">
                                                <span className="text-xs text-surface-200/40 truncate max-w-[120px]">
                                                    By {event.club?.name || event.organizer?.name || "Independent"}
                                                </span>
                                                <Link
                                                    to={`/events/${event._id}`}
                                                    className="text-xs font-semibold text-primary-400 hover:text-primary-300 transition-colors cursor-pointer"
                                                >
                                                    View Details →
                                                </Link>
                                            </div>
                                        </div>
                                    </div>
                                </motion.div>
                            ))
                        )}
                    </div>
                </div>
            </Section>

            {/* ═══════════════════════════════════════════
                POPULAR CLUBS
            ═══════════════════════════════════════════ */}
            <Section id="clubs" className="py-24 sm:py-32 relative">
                <div className="absolute inset-0 bg-gradient-to-b from-transparent via-accent-500/[0.02] to-transparent pointer-events-none" />
                <div className="relative w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-14 gap-4">
                        <div>
                            <SectionHeader
                                label="Find Your Community"
                                labelColor="text-accent-400"
                                title="Popular Clubs"
                                align="left"
                            />
                        </div>
                        <Link
                            to="/clubs"
                            className="group flex items-center gap-2 text-sm font-medium text-accent-400 hover:text-accent-300 transition-colors shrink-0 mb-16"
                        >
                            Browse all clubs
                            <span className="group-hover:translate-x-1 transition-transform">
                                {icons.arrow}
                            </span>
                        </Link>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                        {loadingClubs ? (
                            /* Skeletons */
                            [1, 2, 3].map((i) => (
                                <div key={i} className="animate-pulse bg-white/[0.02] border border-white/[0.04] rounded-2xl p-6 flex flex-col h-[200px]">
                                    <div className="flex items-center gap-4 mb-4">
                                        <div className="w-12 h-12 bg-white/[0.04] rounded-xl" />
                                        <div className="flex-1 space-y-2">
                                            <div className="h-4 bg-white/[0.04] rounded w-2/3" />
                                            <div className="h-3 bg-white/[0.04] rounded w-1/3" />
                                        </div>
                                    </div>
                                    <div className="h-3 bg-white/[0.04] rounded w-full mb-2" />
                                    <div className="h-3 bg-white/[0.04] rounded w-5/6" />
                                    <div className="mt-auto h-8 w-full bg-white/[0.04] rounded-xl" />
                                </div>
                            ))
                        ) : popularClubs.length === 0 ? (
                            <div className="col-span-full text-center py-12 text-surface-200/40 text-sm">
                                No active clubs found.
                            </div>
                        ) : (
                            popularClubs.map((club, i) => (
                                <motion.div
                                    key={club._id}
                                    variants={scaleIn}
                                    initial="hidden"
                                    whileInView="visible"
                                    viewport={{ once: true }}
                                    custom={i}
                                    className="group relative bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.06] hover:border-white/[0.12] rounded-2xl p-6 transition-all duration-300 hover:-translate-y-1 flex flex-col justify-between min-h-0"
                                >
                                    <div>
                                        <div className="flex items-start gap-4">
                                            {/* Club avatar */}
                                            <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${categoryColors[club.category]?.split(" ").slice(0, 2).join(" ") || "from-primary-500/20 to-primary-400/20"} border ${categoryColors[club.category]?.split(" ").pop() || "border-primary-500/20"} flex items-center justify-center text-lg font-bold shrink-0`}>
                                                {club.name.charAt(0)}
                                            </div>
                                            <div className="min-w-0">
                                                <h3 className="text-base font-semibold text-white group-hover:text-primary-300 transition-colors truncate">
                                                    {club.name}
                                                </h3>
                                                <span className={`inline-block mt-1 px-2.5 py-0.5 rounded-full text-[10px] font-medium uppercase tracking-wider border ${categoryBadgeColors[club.category] || "bg-surface-700 text-surface-200 border-white/10"}`}>
                                                    {club.category}
                                                </span>
                                            </div>
                                        </div>

                                        <p className="mt-4 text-sm text-surface-200/50 leading-relaxed line-clamp-2">
                                            {club.description}
                                        </p>
                                    </div>

                                    <div className="mt-5 pt-4 border-t border-white/[0.06] flex items-center justify-between">
                                        <div className="flex items-center gap-1.5 text-sm text-surface-200/40">
                                            {icons.members}
                                            <span>{club.members?.length || 0} members</span>
                                        </div>
                                        <Link
                                            to={`/clubs/${club._id}`}
                                            className="text-xs font-medium text-primary-400 hover:text-primary-300 transition-colors cursor-pointer"
                                        >
                                            View Club →
                                        </Link>
                                    </div>
                                </motion.div>
                            ))
                        )}
                    </div>
                </div>
            </Section>

            {/* ═══════════════════════════════════════════
                AI POWERED FEATURES
            ═══════════════════════════════════════════ */}
            <Section id="ai-features" className="py-24 sm:py-32 relative">
                <div className="absolute inset-0 bg-gradient-to-b from-transparent via-primary-500/[0.03] to-transparent pointer-events-none" />
                <div className="relative w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <SectionHeader
                        label="Powered by AI"
                        labelColor="text-purple-400"
                        title="Smarter Campus"
                        titleMuted="Experience"
                        description="Leveraging artificial intelligence to personalize your campus journey, optimize scheduling, and surface the events and communities that matter most to you."
                    />

                    <div className="grid sm:grid-cols-2 gap-6 lg:gap-8">
                        {[
                            {
                                icon: icons.sparkles,
                                title: "Event Recommendations",
                                desc: "Our AI analyzes your interests, past registrations, and peer activity to surface events you'll love. Never miss an opportunity that aligns with your goals.",
                                gradient: "from-purple-500 to-violet-500",
                                accent: "purple",
                            },
                            {
                                icon: icons.calendarSmall,
                                title: "Smart Scheduling",
                                desc: "Intelligent conflict detection and schedule optimization ensures you can attend more events without overlap. Automatically syncs with your academic calendar.",
                                gradient: "from-blue-500 to-indigo-500",
                                accent: "blue",
                            },
                            {
                                icon: icons.chartBar,
                                title: "Engagement Analytics",
                                desc: "Club leaders and organizers get deep insights into attendance patterns, engagement metrics, and growth trends to make data-driven decisions.",
                                gradient: "from-pink-500 to-rose-500",
                                accent: "pink",
                            },
                            {
                                icon: icons.compass,
                                title: "Personalized Discovery",
                                desc: "A smart feed that learns and adapts to your preferences, surfacing clubs, people, and opportunities tailored uniquely to your campus journey.",
                                gradient: "from-amber-500 to-orange-500",
                                accent: "amber",
                            },
                        ].map((feat, i) => (
                            <motion.div
                                key={feat.title}
                                variants={scaleIn}
                                initial="hidden"
                                whileInView="visible"
                                viewport={{ once: true }}
                                custom={i}
                                className="group relative bg-white/[0.02] hover:bg-white/[0.05] border border-white/[0.06] hover:border-white/[0.12] rounded-2xl p-8 transition-all duration-300 hover:-translate-y-1"
                            >
                                {/* Subtle corner glow */}
                                <div className={`absolute -top-20 -right-20 w-40 h-40 bg-${feat.accent}-500/5 rounded-full blur-[60px] pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-500`} />

                                <div className="relative">
                                    <div
                                        className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${feat.gradient} flex items-center justify-center text-white mb-6 shadow-lg group-hover:scale-105 transition-transform duration-300`}
                                    >
                                        {feat.icon}
                                    </div>
                                    <h3 className="text-xl font-semibold text-white mb-3">
                                        {feat.title}
                                    </h3>
                                    <p className="text-sm sm:text-base text-surface-200/50 leading-relaxed">
                                        {feat.desc}
                                    </p>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </Section>

            {/* ═══════════════════════════════════════════
                FINAL CTA SECTION
            ═══════════════════════════════════════════ */}
            <Section className="py-24 sm:py-32">
                <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="relative rounded-3xl overflow-hidden">
                        {/* Background */}
                        <div className="absolute inset-0 bg-gradient-to-br from-primary-600 via-primary-700 to-primary-900" />
                        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.2),transparent_60%)]" />
                        <div
                            className="absolute inset-0 opacity-10"
                            style={{
                                backgroundImage: `radial-gradient(circle, rgba(255,255,255,0.15) 1px, transparent 1px)`,
                                backgroundSize: "24px 24px",
                            }}
                        />

                        <div className="relative px-8 py-16 sm:px-16 sm:py-24 text-center">
                            <motion.h2
                                variants={fadeUp}
                                initial="hidden"
                                whileInView="visible"
                                viewport={{ once: true }}
                                className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white mb-5 leading-tight"
                            >
                                Ready to get started?
                            </motion.h2>
                            <motion.p
                                variants={fadeUp}
                                initial="hidden"
                                whileInView="visible"
                                viewport={{ once: true }}
                                custom={1}
                                className="text-lg text-white/70 max-w-xl mx-auto mb-10 leading-relaxed"
                            >
                                Join hundreds of students already using UniSphere
                                to make the most of their campus experience.
                            </motion.p>
                            <motion.div
                                variants={fadeUp}
                                initial="hidden"
                                whileInView="visible"
                                viewport={{ once: true }}
                                custom={2}
                                className="flex flex-col sm:flex-row items-center justify-center gap-4"
                            >
                                <Link
                                    to="/register"
                                    className="px-8 py-4 bg-white text-primary-700 font-semibold rounded-2xl hover:bg-white/90 transition-all duration-200 shadow-2xl hover:-translate-y-0.5"
                                >
                                    Create Free Account
                                </Link>
                                <Link
                                    to="/events"
                                    className="px-8 py-4 bg-white/10 text-white font-semibold rounded-2xl border border-white/20 hover:bg-white/20 transition-all duration-200 hover:-translate-y-0.5 backdrop-blur-sm"
                                >
                                    Browse Events
                                </Link>
                            </motion.div>
                        </div>
                    </div>
                </div>
            </Section>

            <Footer />
        </div>
    );
};

export default LandingPage;
