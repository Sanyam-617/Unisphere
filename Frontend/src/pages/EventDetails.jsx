import { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import Navbar from "../components/Navbar/Navbar";
import Footer from "../components/Footer/Footer";
import { useAuth } from "../context/AuthContext";
import {
    getEvent,
    getEvents,
    registerForEvent,
    getMyRegistrations,
    cancelRegistration,
    cancelEvent,
    submitFeedback,
    getEventFeedback,
} from "../api";

const categoryBadgeColors = {
    technical: "bg-cyan-500/10 text-cyan-400 border border-cyan-500/20",
    cultural: "bg-rose-500/10 text-rose-400 border border-rose-500/20",
    academic: "bg-amber-500/10 text-amber-400 border border-amber-500/20",
    sports: "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20",
    social: "bg-purple-500/10 text-purple-400 border border-purple-500/20",
    other: "bg-white/5 text-surface-300 border border-white/5",
};

const formatDateLong = (dateStr) => {
    if (!dateStr) return "";
    const d = new Date(dateStr);
    return d.toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric",
    });
};

const formatDateShort = (dateStr) => {
    if (!dateStr) return "";
    const d = new Date(dateStr);
    return d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
    });
};

const EventDetails = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { isAuthenticated, user } = useAuth();

    const [event, setEvent] = useState(null);
    const [relatedEvents, setRelatedEvents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(false);
    const [error, setError] = useState(null);

    // Registration state
    const [isRegistered, setIsRegistered] = useState(false);
    const [registrationId, setRegistrationId] = useState(null);
    const [successMessage, setSuccessMessage] = useState("");

    // Delete state
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [deleteLoading, setDeleteLoading] = useState(false);

    // Feedback states
    const [feedbacks, setFeedbacks] = useState([]);
    const [averageRating, setAverageRating] = useState(null);
    const [ratingDistribution, setRatingDistribution] = useState(null);
    const [hasAttended, setHasAttended] = useState(false);
    const [hasSubmittedFeedback, setHasSubmittedFeedback] = useState(false);
    const [feedbackLoading, setFeedbackLoading] = useState(true);
    const [submittingFeedback, setSubmittingFeedback] = useState(false);
    const [newRating, setNewRating] = useState(5);
    const [newComment, setNewComment] = useState("");
    const [feedbackSuccess, setFeedbackSuccess] = useState("");

    // Fetch event details and related events
    useEffect(() => {
        const fetchEventDetails = async () => {
            try {
                setLoading(true);
                setError(null);

                // 1. Fetch main event details
                const res = await getEvent(id);
                if (res.data && res.data.success) {
                    const eventData = res.data.event;
                    setEvent(eventData);

                    // 2. Fetch related events by category
                    try {
                        const relatedRes = await getEvents({
                            category: eventData.category,
                            status: "approved",
                            limit: 4,
                        });
                        if (relatedRes.data && relatedRes.data.success) {
                            const filtered = (relatedRes.data.events || []).filter(
                                (e) => e._id !== id
                            );
                            setRelatedEvents(filtered.slice(0, 3));
                        }
                    } catch (err) {
                        console.error("Failed to fetch related events:", err);
                    }
                } else {
                    setError("Event not found or could not be loaded.");
                }
            } catch (err) {
                console.error("Error fetching event:", err);
                setError("Failed to fetch event details. Please check the URL or try again later.");
            } finally {
                setLoading(false);
            }
        };

        fetchEventDetails();
    }, [id]);

    // Check registration status if authenticated
    useEffect(() => {
        const checkRegistration = async () => {
            if (!isAuthenticated) {
                setIsRegistered(false);
                setRegistrationId(null);
                setHasAttended(false);
                return;
            }

            try {
                const res = await getMyRegistrations({ limit: 100 });
                if (res.data && res.data.success) {
                    const reg = (res.data.registrations || []).find(
                        (r) => r.event?._id === id
                    );
                    if (reg) {
                        setRegistrationId(reg._id);
                        if (reg.status === "registered") {
                            setIsRegistered(true);
                            setHasAttended(false);
                        } else if (reg.status === "attended") {
                            setIsRegistered(false);
                            setHasAttended(true);
                        } else {
                            setIsRegistered(false);
                            setHasAttended(false);
                        }
                    } else {
                        setIsRegistered(false);
                        setRegistrationId(null);
                        setHasAttended(false);
                    }
                }
            } catch (err) {
                console.error("Error checking registration status:", err);
            }
        };

        checkRegistration();
    }, [id, isAuthenticated]);

    const fetchFeedback = async () => {
        try {
            setFeedbackLoading(true);
            const res = await getEventFeedback(id);
            if (res.data && res.data.success) {
                setFeedbacks(res.data.feedbacks || []);
                setAverageRating(res.data.averageRating);
                setRatingDistribution(res.data.ratingDistribution || { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 });
                
                // Check if current user has already submitted feedback
                if (isAuthenticated && user) {
                    const userId = user._id || user.id;
                    const found = (res.data.feedbacks || []).some((f) => {
                        const reviewerId = f.user?._id || f.user;
                        return reviewerId === userId;
                    });
                    setHasSubmittedFeedback(found);
                }
            }
        } catch (err) {
            console.error("Error fetching feedback:", err);
        } finally {
            setFeedbackLoading(false);
        }
    };

    useEffect(() => {
        fetchFeedback();
    }, [id, isAuthenticated, user]);

    const handleFeedbackSubmit = async (e) => {
        e.preventDefault();
        if (!isAuthenticated) {
            navigate("/login");
            return;
        }
        setSubmittingFeedback(true);
        setFeedbackSuccess("");
        try {
            const res = await submitFeedback({
                eventId: id,
                rating: newRating,
                comment: newComment,
            });
            if (res.data && res.data.success) {
                setFeedbackSuccess("Thank you for your feedback!");
                setHasSubmittedFeedback(true);
                setNewComment("");
                await fetchFeedback();
            }
        } catch (err) {
            console.error("Failed to submit feedback:", err);
            alert(err.response?.data?.message || "Failed to submit feedback. Please try again.");
        } finally {
            setSubmittingFeedback(false);
        }
    };

    // Handle Registration / Cancellation
    const handleRegistrationToggle = async () => {
        if (!isAuthenticated) {
            navigate("/login");
            return;
        }

        setSuccessMessage("");
        setActionLoading(true);
        try {
            if (isRegistered) {
                // Cancel Registration
                const res = await cancelRegistration(registrationId);
                if (res.data && res.data.success) {
                    setIsRegistered(false);
                    setRegistrationId(null);
                    setSuccessMessage("Successfully cancelled registration.");
                    setEvent((prev) => ({
                        ...prev,
                        registrationCount: Math.max(0, prev.registrationCount - 1),
                    }));
                    // Refresh registration count from backend
                    try {
                        const updatedRes = await getEvent(id);
                        if (updatedRes.data && updatedRes.data.success) {
                            setEvent(updatedRes.data.event);
                        }
                    } catch (e) {
                        console.error("Failed to refresh event details:", e);
                    }
                }
            } else {
                // Register
                const res = await registerForEvent({ eventId: id });
                if (res.data && res.data.success) {
                    setIsRegistered(true);
                    setRegistrationId(res.data.registration._id);
                    setSuccessMessage("Successfully registered for this event!");
                    setEvent((prev) => ({
                        ...prev,
                        registrationCount: prev.registrationCount + 1,
                    }));
                    // Refresh registration count from backend
                    try {
                        const updatedRes = await getEvent(id);
                        if (updatedRes.data && updatedRes.data.success) {
                            setEvent(updatedRes.data.event);
                        }
                    } catch (e) {
                        console.error("Failed to refresh event details:", e);
                    }
                }
            }
        } catch (err) {
            console.error("Failed to update registration:", err);
            alert(err.response?.data?.message || "Something went wrong. Please try again.");
        } finally {
            setActionLoading(false);
        }
    };

    const handleDeleteEvent = async () => {
        setDeleteLoading(true);
        try {
            await cancelEvent(id);
            setShowDeleteModal(false);
            navigate(user?.role === "admin" ? "/admin/dashboard" : "/faculty/dashboard");
        } catch (err) {
            console.error("Failed to delete event:", err);
            alert(err.response?.data?.message || "Failed to delete event.");
        } finally {
            setDeleteLoading(false);
        }
    };

    const isOrganizer = event && (
        event.organizer?._id === user?.id || 
        event.organizer?._id === user?._id ||
        event.organizer === user?.id ||
        event.organizer === user?._id
    );

    const isRegistrationDeadlinePassed = event && event.registrationDeadline && (
        new Date() > new Date(event.registrationDeadline)
    );

    const isCapacityFull = event && event.capacity > 0 && (
        event.registrationCount >= event.capacity
    );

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
                
                {/* Back Link */}
                <div className="mb-8">
                    <Link
                        to="/events"
                        className="inline-flex items-center gap-2 text-sm text-surface-200/60 hover:text-white transition-colors"
                    >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                        </svg>
                        Back to Events
                    </Link>
                </div>

                {loading ? (
                    /* Skeletons */
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        <div className="lg:col-span-2 space-y-6 animate-pulse">
                            <div className="h-[360px] bg-white/[0.03] rounded-3xl border border-white/[0.04]" />
                            <div className="h-10 w-2/3 bg-white/[0.03] rounded-lg" />
                            <div className="h-6 w-20 bg-white/[0.03] rounded-full" />
                            <div className="space-y-3 pt-4">
                                <div className="h-4 w-full bg-white/[0.03] rounded" />
                                <div className="h-4 w-full bg-white/[0.03] rounded" />
                                <div className="h-4 w-4/5 bg-white/[0.03] rounded" />
                            </div>
                        </div>
                        <div className="space-y-6 animate-pulse">
                            <div className="h-[380px] bg-white/[0.03] rounded-2xl border border-white/[0.04]" />
                        </div>
                    </div>
                ) : error ? (
                    /* Error State */
                    <div className="max-w-md mx-auto py-16 px-6 bg-white/[0.02] border border-white/[0.06] rounded-3xl text-center flex flex-col items-center justify-center">
                        <div className="w-16 h-16 rounded-2xl bg-white/[0.03] border border-red-500/20 flex items-center justify-center mb-6 text-red-400">
                            <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                            </svg>
                        </div>
                        <h3 className="text-lg font-bold text-white mb-2">Error Loading Event</h3>
                        <p className="text-sm text-surface-200/50 leading-relaxed mb-6">
                            {error}
                        </p>
                        <Link
                            to="/events"
                            className="px-5 py-2.5 bg-white/5 hover:bg-white/10 text-white text-xs font-semibold rounded-xl border border-white/10 hover:border-white/20 transition-all duration-200"
                        >
                            Return to Explore Events
                        </Link>
                    </div>
                ) : (
                    /* Event Content Grid */
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
                        {/* Main Event Column */}
                        <div className="lg:col-span-2 space-y-8">
                            
                            {/* Cover Image */}
                            <div className="relative h-[360px] md:h-[420px] rounded-3xl overflow-hidden bg-surface-900 border border-white/[0.06] flex items-center justify-center">
                                {event.banner ? (
                                    <img
                                        src={event.banner}
                                        alt={event.title}
                                        className="w-full h-full object-cover"
                                        onError={(e) => {
                                            e.target.onerror = null;
                                            e.target.style.display = "none";
                                            const parent = e.target.parentElement;
                                            if (parent) {
                                                const placeholder = parent.querySelector(".fallback-bg-details");
                                                if (placeholder) placeholder.style.display = "flex";
                                            }
                                        }}
                                    />
                                ) : null}

                                {/* Fallback Cover */}
                                <div
                                    className="fallback-bg-details absolute inset-0 bg-gradient-to-br from-primary-950/40 via-surface-900 to-purple-950/40 flex flex-col items-center justify-center p-6 text-center"
                                    style={{ display: event.banner ? "none" : "flex" }}
                                >
                                    <div className="w-16 h-16 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-primary-400 mb-3">
                                        <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
                                        </svg>
                                    </div>
                                    <span className="text-xs uppercase tracking-wider text-surface-200/40 font-bold">UniSphere Live Event</span>
                                </div>

                                {/* Category Badge */}
                                <span className={`absolute top-6 left-6 px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider ${
                                    categoryBadgeColors[event.category || "other"]
                                }`}>
                                    {event.category || "other"}
                                </span>
                            </div>

                            {/* Event Title */}
                            <div>
                                <h1 className="text-3xl sm:text-4xl font-extrabold text-white leading-tight">
                                    {event.title}
                                </h1>
                                <div className="mt-3 flex flex-wrap gap-2">
                                    <span className="px-2.5 py-0.5 rounded-full text-xs bg-white/10 text-white capitalize border border-white/10">
                                        Type: {event.type || "event"}
                                    </span>
                                    <span className="px-2.5 py-0.5 rounded-full text-xs bg-white/10 text-white capitalize border border-white/10">
                                        Mode: {event.mode || "offline"}
                                    </span>
                                    {event.lifecycleStatus && (
                                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border capitalize ${
                                            event.lifecycleStatus === "upcoming" ? "bg-cyan-500/10 text-cyan-400 border-cyan-500/20" :
                                            event.lifecycleStatus === "ongoing" ? "bg-amber-500/10 text-amber-400 border-amber-500/20" :
                                            event.lifecycleStatus === "completed" ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" :
                                            "bg-red-500/10 text-red-400 border-red-500/20"
                                        }`}>
                                            Status: {event.lifecycleStatus}
                                        </span>
                                    )}
                                </div>
                                {averageRating && (
                                    <div className="flex items-center gap-1.5 text-amber-400 font-semibold text-sm mt-3">
                                        <svg className="w-4 h-4 fill-current shrink-0" viewBox="0 0 20 20">
                                            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                                        </svg>
                                        <span>{averageRating.toFixed(1)}</span>
                                        <span className="text-surface-200/40 text-xs">({feedbacks.length} {feedbacks.length === 1 ? 'review' : 'reviews'})</span>
                                    </div>
                                )}
                            </div>

                            {/* Event Description */}
                            <div className="prose prose-invert max-w-none">
                                <h2 className="text-xl font-bold text-white pb-3 border-b border-white/[0.06] mb-4">
                                    About Event
                                </h2>
                                <p className="text-sm sm:text-base text-surface-200/70 leading-relaxed whitespace-pre-line">
                                    {event.description}
                                </p>
                            </div>

                            {/* Feedback Section */}
                            <div className="pt-8 border-t border-white/[0.06] space-y-8">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                    <h2 className="text-xl font-bold text-white">
                                        Feedback & Reviews
                                    </h2>
                                    {averageRating && (
                                        <div className="flex items-center gap-1.5 text-amber-400 font-semibold text-sm">
                                            <svg className="w-5 h-5 fill-current" viewBox="0 0 20 20">
                                                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                                            </svg>
                                            <span className="text-base font-bold">{averageRating.toFixed(1)}</span>
                                            <span className="text-surface-200/40 text-xs">({feedbacks.length} {feedbacks.length === 1 ? 'review' : 'reviews'})</span>
                                        </div>
                                    )}
                                </div>

                                {/* Aggregated Rating Panel & Distribution */}
                                {feedbacks.length > 0 && ratingDistribution ? (
                                    <div className="grid sm:grid-cols-3 gap-6 bg-white/[0.02] border border-white/[0.04] p-6 rounded-2xl">
                                        <div className="flex flex-col items-center justify-center text-center sm:border-r border-white/[0.06] pr-6">
                                            <p className="text-5xl font-extrabold text-white">{averageRating ? averageRating.toFixed(1) : "—"}</p>
                                            <div className="flex items-center gap-1 mt-2 mb-1">
                                                {[1, 2, 3, 4, 5].map((star) => (
                                                    <svg
                                                        key={star}
                                                        className={`w-5 h-5 ${
                                                            star <= Math.round(averageRating || 0)
                                                                ? "text-amber-400 fill-current"
                                                                : "text-white/10"
                                                        }`}
                                                        viewBox="0 0 20 20"
                                                    >
                                                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                                                    </svg>
                                                ))}
                                            </div>
                                            <p className="text-xs text-surface-200/40">Average Rating</p>
                                        </div>

                                        <div className="sm:col-span-2 space-y-2.5">
                                            {[5, 4, 3, 2, 1].map((ratingVal) => {
                                                const count = ratingDistribution[ratingVal] || 0;
                                                const pct = feedbacks.length > 0 ? (count / feedbacks.length) * 100 : 0;
                                                return (
                                                    <div key={ratingVal} className="flex items-center gap-3 text-xs">
                                                        <span className="w-3 text-right text-surface-200/60 font-semibold">{ratingVal}</span>
                                                        <svg className="w-3.5 h-3.5 text-amber-400 fill-current" viewBox="0 0 20 20">
                                                            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                                                        </svg>
                                                        <div className="flex-1 h-2 bg-white/[0.04] rounded-full overflow-hidden">
                                                            <div
                                                                className="h-full bg-gradient-to-r from-amber-500 to-amber-400 rounded-full"
                                                                style={{ width: `${pct}%` }}
                                                            />
                                                        </div>
                                                        <span className="w-8 text-right text-surface-200/40">{count}</span>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                ) : (
                                    <div className="text-center py-8 bg-white/[0.02] border border-white/[0.04] rounded-2xl">
                                        <p className="text-sm text-surface-200/40">No reviews submitted yet.</p>
                                    </div>
                                )}

                                {/* Submit Feedback Form */}
                                {hasAttended && !hasSubmittedFeedback && (
                                    <div className="bg-gradient-to-br from-primary-950/20 via-white/[0.02] to-accent-950/20 border border-white/[0.06] p-6 rounded-2xl space-y-4">
                                        <div>
                                            <h3 className="text-base font-bold text-white">How was your experience?</h3>
                                            <p className="text-xs text-surface-200/50 mt-1">Please leave a rating and share your feedback for this event.</p>
                                        </div>

                                        <form onSubmit={handleFeedbackSubmit} className="space-y-4">
                                            {/* Star selector */}
                                            <div className="flex items-center gap-2">
                                                {[1, 2, 3, 4, 5].map((star) => (
                                                    <button
                                                        key={star}
                                                        type="button"
                                                        onClick={() => setNewRating(star)}
                                                        className="text-2xl transition-all hover:scale-110 focus:outline-none cursor-pointer"
                                                    >
                                                        <svg
                                                            className={`w-8 h-8 ${
                                                                star <= newRating ? "text-amber-400 fill-current" : "text-white/10"
                                                            }`}
                                                            viewBox="0 0 20 20"
                                                        >
                                                            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                                                        </svg>
                                                    </button>
                                                ))}
                                            </div>

                                            {/* Comment textarea */}
                                            <textarea
                                                value={newComment}
                                                onChange={(e) => setNewComment(e.target.value)}
                                                placeholder="Write your review... (optional)"
                                                rows={3}
                                                className="w-full px-4 py-3 bg-white/[0.03] border border-white/10 hover:border-white/20 focus:border-primary-500 rounded-xl text-sm placeholder-surface-200/30 text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20 resize-none transition-all"
                                            />

                                            {/* Submit button */}
                                            <button
                                                type="submit"
                                                disabled={submittingFeedback}
                                                className="px-5 py-2.5 bg-primary-600 hover:bg-primary-500 text-white text-xs font-semibold rounded-xl border border-primary-500/20 shadow-md transition-all duration-200 cursor-pointer disabled:opacity-50"
                                            >
                                                {submittingFeedback ? "Submitting..." : "Submit Feedback"}
                                            </button>
                                        </form>
                                    </div>
                                )}

                                {/* Success message */}
                                <AnimatePresence>
                                    {feedbackSuccess && (
                                        <motion.div
                                            initial={{ opacity: 0, y: -10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, y: -10 }}
                                            className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs rounded-xl flex items-center gap-2"
                                        >
                                            <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                            </svg>
                                            <span>{feedbackSuccess}</span>
                                        </motion.div>
                                    )}
                                </AnimatePresence>

                                {/* Reviews List */}
                                {feedbacks.length > 0 && (
                                    <div className="space-y-4">
                                        <h3 className="text-xs font-semibold uppercase tracking-wider text-surface-200/40">
                                            Student Reviews
                                        </h3>
                                        <div className="space-y-3">
                                            {feedbacks.map((f) => (
                                                <div key={f._id} className="p-4 bg-white/[0.01] border border-white/[0.04] rounded-xl space-y-2">
                                                    <div className="flex items-center justify-between">
                                                        <div className="flex items-center gap-2.5">
                                                            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-500/10 to-accent-500/10 flex items-center justify-center text-xs font-bold text-primary-300">
                                                                {f.user?.name?.charAt(0)?.toUpperCase() || "?"}
                                                            </div>
                                                            <div>
                                                                <p className="text-xs font-semibold text-white">{f.user?.name || "Student"}</p>
                                                                <p className="text-[10px] text-surface-200/40">{f.user?.department || "Student"}</p>
                                                            </div>
                                                        </div>
                                                        <div className="flex items-center gap-1">
                                                            {[1, 2, 3, 4, 5].map((star) => (
                                                                <svg
                                                                    key={star}
                                                                    className={`w-3.5 h-3.5 ${
                                                                        star <= f.rating ? "text-amber-400 fill-current" : "text-white/10"
                                                                    }`}
                                                                    viewBox="0 0 20 20"
                                                                >
                                                                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                                                                </svg>
                                                            ))}
                                                        </div>
                                                    </div>
                                                    {f.comment && (
                                                        <p className="text-xs sm:text-sm text-surface-200/70 pl-10 leading-relaxed italic">
                                                            "{f.comment}"
                                                        </p>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Logistics Sidebar */}
                        <div className="lg:col-span-1 space-y-6 lg:sticky lg:top-28">
                            <div className="bg-white/[0.02] border border-white/[0.06] rounded-2xl p-6 space-y-6">
                                <h3 className="text-lg font-bold text-white pb-3 border-b border-white/[0.06]">
                                    Logistics & Details
                                </h3>

                                <div className="space-y-4">
                                    {/* Date */}
                                    <div className="flex gap-3 items-start">
                                        <div className="w-8 h-8 rounded-lg bg-primary-500/10 border border-primary-500/20 flex items-center justify-center text-primary-400 shrink-0 mt-0.5">
                                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                            </svg>
                                        </div>
                                        <div>
                                            <div className="text-[10px] uppercase tracking-wider text-surface-200/40 font-bold">Date</div>
                                            <div className="text-sm text-surface-200/90 font-semibold">{formatDateLong(event.date)}</div>
                                        </div>
                                    </div>

                                    {/* Time */}
                                    {(event.startTime || event.endTime) && (
                                        <div className="flex gap-3 items-start">
                                            <div className="w-8 h-8 rounded-lg bg-primary-500/10 border border-primary-500/20 flex items-center justify-center text-primary-400 shrink-0 mt-0.5">
                                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                </svg>
                                            </div>
                                            <div>
                                                <div className="text-[10px] uppercase tracking-wider text-surface-200/40 font-bold">Time</div>
                                                <div className="text-sm text-surface-200/90 font-semibold">
                                                    {event.startTime || "TBD"} {event.endTime ? ` - ${event.endTime}` : ""}
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {/* Location */}
                                    <div className="flex gap-3 items-start">
                                        <div className="w-8 h-8 rounded-lg bg-primary-500/10 border border-primary-500/20 flex items-center justify-center text-primary-400 shrink-0 mt-0.5">
                                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                                            </svg>
                                        </div>
                                        <div className="min-w-0">
                                            <div className="text-[10px] uppercase tracking-wider text-surface-200/40 font-bold">Venue</div>
                                            <div className="text-sm text-surface-200/90 font-semibold truncate">
                                                {event.venue || "TBD"}
                                            </div>
                                            {event.mode === "online" && event.meetingLink && (
                                                <a
                                                    href={event.meetingLink}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="inline-flex items-center gap-1 text-xs text-primary-400 hover:text-primary-300 font-semibold mt-1"
                                                >
                                                    Join Online Meeting
                                                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                                        <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                                                    </svg>
                                                </a>
                                            )}
                                        </div>
                                    </div>

                                    {/* Organizer Info */}
                                    <div className="flex gap-3 items-start">
                                        <div className="w-8 h-8 rounded-lg bg-primary-500/10 border border-primary-500/20 flex items-center justify-center text-primary-400 shrink-0 mt-0.5">
                                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                                            </svg>
                                        </div>
                                        <div className="min-w-0">
                                            <div className="text-[10px] uppercase tracking-wider text-surface-200/40 font-bold">Organizer</div>
                                            <div className="text-sm text-surface-200/90 font-semibold truncate">
                                                {event.club?.name || event.organizer?.name || "Independent"}
                                            </div>
                                            {event.club && (
                                                <span className="text-[10px] text-surface-200/50 block font-medium mt-0.5">
                                                    Campus Club
                                                </span>
                                            )}
                                            {event.organizer && !event.club && (
                                                <span className="text-[10px] text-surface-200/50 block font-medium mt-0.5">
                                                    Host: {event.organizer.name} ({event.organizer.department || "Faculty"})
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    {/* Registrations count */}
                                    <div className="flex gap-3 items-start">
                                        <div className="w-8 h-8 rounded-lg bg-primary-500/10 border border-primary-500/20 flex items-center justify-center text-primary-400 shrink-0 mt-0.5">
                                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0zm-13.5 0a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" />
                                            </svg>
                                        </div>
                                        <div>
                                            <div className="text-[10px] uppercase tracking-wider text-surface-200/40 font-bold">Attendance Limit</div>
                                            <div className="text-sm text-surface-200/90 font-semibold">
                                                {event.registrationCount || 0}
                                                {event.capacity > 0 ? ` / ${event.capacity} registered` : " registered (unlimited)"}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Attendance Stats Section */}
                                    <div className="border-t border-white/[0.06] pt-5 space-y-3">
                                        <div className="text-[10px] uppercase tracking-wider text-surface-200/40 font-bold">Attendance Stats</div>
                                        <div className="grid grid-cols-3 gap-2">
                                            <div className="bg-white/[0.02] border border-white/[0.04] rounded-xl p-3 text-center">
                                                <p className="text-lg font-bold text-white">{event.registrationCount || 0}</p>
                                                <p className="text-[9px] text-surface-200/40 mt-0.5">Registered</p>
                                            </div>
                                            <div className="bg-white/[0.02] border border-white/[0.04] rounded-xl p-3 text-center">
                                                <p className="text-lg font-bold text-accent-400">{event.attendedCount || 0}</p>
                                                <p className="text-[9px] text-surface-200/40 mt-0.5">Present</p>
                                            </div>
                                            <div className="bg-white/[0.02] border border-white/[0.04] rounded-xl p-3 text-center">
                                                <p className="text-lg font-bold text-primary-400">
                                                    {event.registrationCount > 0 
                                                        ? Math.round(((event.attendedCount || 0) / event.registrationCount) * 100) 
                                                        : 0}%
                                                </p>
                                                <p className="text-[9px] text-surface-200/40 mt-0.5">Rate</p>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Actions area */}
                                <div className="border-t border-white/[0.06] pt-5 space-y-4">
                                    <AnimatePresence>
                                        {successMessage && (
                                            <motion.div
                                                initial={{ opacity: 0, y: -10 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                exit={{ opacity: 0, y: -10 }}
                                                className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs rounded-xl flex items-center gap-2"
                                            >
                                                <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                </svg>
                                                <span>{successMessage}</span>
                                            </motion.div>
                                        )}
                                    </AnimatePresence>

                                    {isOrganizer || user?.role === "admin" ? (
                                        <div className="flex flex-col gap-3">
                                            <div className="w-full text-center py-3 bg-white/5 border border-white/10 rounded-xl text-xs font-semibold text-primary-400">
                                                {user?.role === "admin" && !isOrganizer ? "You are viewing as Admin" : "You are hosting this event"}
                                            </div>
                                            <Link
                                                to={`/events/${id}/edit`}
                                                className="w-full py-3.5 text-center text-sm font-semibold rounded-xl bg-primary-600 hover:bg-primary-500 text-white border border-primary-500/20 shadow-md transition-all duration-200 cursor-pointer"
                                            >
                                                Edit Event
                                            </Link>
                                            <button
                                                type="button"
                                                onClick={() => setShowDeleteModal(true)}
                                                className="w-full py-3.5 text-center text-sm font-semibold rounded-xl bg-red-950/20 hover:bg-red-900/40 text-red-400 border border-red-500/20 shadow-md transition-all duration-200 cursor-pointer"
                                            >
                                                Delete Event
                                            </button>
                                        </div>
                                    ) : event.lifecycleStatus === "cancelled" ? (
                                        <div className="w-full text-center py-3 bg-red-500/10 border border-red-500/20 rounded-xl text-xs font-semibold text-red-400">
                                            Event Cancelled
                                        </div>
                                    ) : event.lifecycleStatus === "completed" ? (
                                        <div className="w-full text-center py-3 bg-white/5 border border-white/10 rounded-xl text-xs font-semibold text-surface-200/50">
                                            Event Completed (Registration Closed)
                                        </div>
                                    ) : isRegistrationDeadlinePassed ? (
                                        <div className="w-full text-center py-3 bg-white/5 border border-white/10 rounded-xl text-xs font-semibold text-red-400">
                                            Registration Deadline Passed
                                        </div>
                                    ) : isCapacityFull && !isRegistered ? (
                                        <div className="w-full text-center py-3 bg-white/5 border border-white/10 rounded-xl text-xs font-semibold text-amber-400">
                                            Event Full (Capacity Reached)
                                        </div>
                                    ) : (
                                        <button
                                            disabled={actionLoading || (isAuthenticated && isRegistered)}
                                            onClick={handleRegistrationToggle}
                                            className={`w-full py-3 text-sm font-semibold rounded-xl transition-all duration-200 shadow-md flex items-center justify-center gap-2 ${
                                                actionLoading
                                                    ? "bg-primary-700/50 text-white/50 border border-primary-600/20 cursor-not-allowed"
                                                    : !isAuthenticated
                                                    ? "bg-white text-surface-950 hover:bg-white/90 border border-transparent shadow-white/5 cursor-pointer"
                                                    : isRegistered
                                                    ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 cursor-not-allowed"
                                                    : "bg-primary-600 hover:bg-primary-500 text-white border border-primary-500/20 shadow-primary-500/10 hover:shadow-primary-500/20 cursor-pointer"
                                            }`}
                                        >
                                            {actionLoading ? (
                                                <>
                                                    <svg className="animate-spin -ml-1 mr-3 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth={4} />
                                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                                    </svg>
                                                    Updating...
                                                </>
                                            ) : !isAuthenticated ? (
                                                "Login to Register"
                                            ) : isRegistered ? (
                                                "Registered"
                                            ) : (
                                                "Register Now"
                                            )}
                                        </button>
                                    )}

                                    {/* Registration deadline banner */}
                                    {event.registrationDeadline && !isRegistrationDeadlinePassed && (
                                        <p className="text-[10px] text-surface-200/40 text-center mt-3 font-medium">
                                            Register before {formatDateShort(event.registrationDeadline)}
                                        </p>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Related Events Section */}
                {!loading && !error && relatedEvents.length > 0 && (
                    <div className="mt-20 pt-12 border-t border-white/[0.06]">
                        <h2 className="text-2xl font-bold text-white mb-8">
                            Related Events
                        </h2>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {relatedEvents.map((relEvent, idx) => {
                                const relCategory = relEvent.category || "other";
                                const relOrganizer = relEvent.club?.name || relEvent.organizer?.name || "Independent Organizer";

                                return (
                                    <motion.div
                                        key={relEvent._id}
                                        initial={{ opacity: 0, y: 15 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ duration: 0.4, delay: idx * 0.05 }}
                                        className="group relative bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.06] hover:border-white/[0.12] rounded-2xl overflow-hidden transition-all duration-300 hover:-translate-y-1 flex flex-col h-[420px]"
                                    >
                                        <div className="h-1 bg-gradient-to-r from-primary-500 to-purple-500" />
                                        
                                        {/* Image Area */}
                                        <div className="relative h-44 overflow-hidden bg-surface-900 flex items-center justify-center">
                                            {relEvent.banner ? (
                                                <img
                                                    src={relEvent.banner}
                                                    alt={relEvent.title}
                                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                                    onError={(e) => {
                                                        e.target.onerror = null;
                                                        e.target.style.display = "none";
                                                        const parent = e.target.parentElement;
                                                        if (parent) {
                                                            const placeholder = parent.querySelector(".fallback-bg-rel");
                                                            if (placeholder) placeholder.style.display = "flex";
                                                        }
                                                    }}
                                                />
                                            ) : null}

                                            {/* Fallback */}
                                            <div
                                                className="fallback-bg-rel absolute inset-0 bg-gradient-to-br from-primary-950/80 via-surface-900 to-purple-950/80 flex flex-col items-center justify-center p-4"
                                                style={{ display: relEvent.banner ? "none" : "flex" }}
                                            >
                                                <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-primary-400 mb-2">
                                                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                                                        <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
                                                    </svg>
                                                </div>
                                                <span className="text-[10px] uppercase tracking-wider text-surface-200/40 font-semibold">UniSphere Event</span>
                                            </div>

                                            <span className={`absolute top-4 left-4 px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider ${
                                                categoryBadgeColors[relCategory] || categoryBadgeColors.other
                                            }`}>
                                                {relCategory}
                                            </span>
                                        </div>

                                        {/* Card content */}
                                        <div className="p-5 flex-1 flex flex-col justify-between min-h-0">
                                            <div className="space-y-3 min-h-0">
                                                <h3 className="text-base font-bold text-white group-hover:text-primary-300 transition-colors line-clamp-1 leading-snug">
                                                    {relEvent.title}
                                                </h3>

                                                <div className="space-y-2 text-xs text-surface-200/60">
                                                    <div className="flex items-center gap-2">
                                                        <svg className="w-3.5 h-3.5 text-primary-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                        </svg>
                                                        <span>{formatDateShort(relEvent.date)}</span>
                                                    </div>

                                                    <div className="flex items-center gap-2">
                                                        <svg className="w-3.5 h-3.5 text-primary-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                                            <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                                            <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                                                        </svg>
                                                        <span className="truncate">{relEvent.venue || "TBD"}</span>
                                                    </div>

                                                    <div className="flex items-center gap-2">
                                                        <svg className="w-3.5 h-3.5 text-primary-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                                            <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                                                        </svg>
                                                        <span className="truncate">{relOrganizer}</span>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="mt-4 pt-4 border-t border-white/[0.06]">
                                                <div className="flex items-center justify-between text-xs text-surface-200/50 mb-3">
                                                    <span>{relEvent.registrationCount || 0} registered</span>
                                                    {relEvent.capacity > 0 && <span>Limit: {relEvent.capacity}</span>}
                                                </div>

                                                <Link
                                                    to={`/events/${relEvent._id}`}
                                                    className="w-full inline-block text-center py-2 text-xs font-semibold text-white bg-white/5 hover:bg-primary-600 rounded-xl transition-all duration-200 border border-white/10 hover:border-transparent"
                                                >
                                                    View Details
                                                </Link>
                                            </div>
                                        </div>
                                    </motion.div>
                                );
                            })}
                        </div>
                    </div>
                )}
            </main>

            <Footer />
            {/* Delete Confirmation Modal */}
            <AnimatePresence>
                {showDeleteModal && event && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
                        onClick={() => setShowDeleteModal(false)}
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
                                Are you sure you want to delete <span className="text-white font-bold">"{event.title}"</span>? This action will notify all registered users and cannot be undone.
                            </p>
                            <div className="flex items-center justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={() => setShowDeleteModal(false)}
                                    disabled={deleteLoading}
                                    className="px-4 py-2 text-xs font-medium text-surface-200/60 hover:text-white bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.06] rounded-lg transition-all cursor-pointer disabled:opacity-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    onClick={handleDeleteEvent}
                                    disabled={deleteLoading}
                                    className="px-4 py-2 text-xs font-medium text-white bg-red-600 hover:bg-red-500 rounded-lg transition-all cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                                >
                                    {deleteLoading ? (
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

export default EventDetails;
