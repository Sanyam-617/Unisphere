import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { motion } from "framer-motion";
import Navbar from "../components/Navbar/Navbar";
import Footer from "../components/Footer/Footer";
import { useAuth } from "../context/AuthContext";
import { getClub, getClubEvents, addClubMember, removeClubMember, getMe } from "../api";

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
    social: "from-purple-500/20 to-violet-500/20 text-violet-400",
    other: "from-surface-700/20 to-surface-600/20 text-surface-300",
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

const ClubDetails = () => {
    const { id } = useParams();
    const { user, setUser } = useAuth();
    const [club, setClub] = useState(null);
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadingEvents, setLoadingEvents] = useState(true);
    const [error, setError] = useState(null);
    const [joinLoading, setJoinLoading] = useState(false);
    const [leaveLoading, setLeaveLoading] = useState(false);
    const [successMsg, setSuccessMsg] = useState("");
    const [errorMsg, setErrorMsg] = useState("");

    const userId = user?.id || user?._id;

    const fetchClubData = async () => {
        try {
            setLoading(true);
            setError(null);
            const res = await getClub(id);
            if (res.data && res.data.success) {
                setClub(res.data.club);
            } else {
                setError("Failed to retrieve club details.");
            }
        } catch (err) {
            console.error("Error fetching club details:", err);
            setError("Could not load club details. Please check your connection.");
        } finally {
            setLoading(false);
        }
    };

    const fetchClubEventsData = async () => {
        try {
            setLoadingEvents(true);
            const res = await getClubEvents(id, { limit: 10 });
            if (res.data && res.data.success) {
                setEvents(res.data.events || []);
            }
        } catch (err) {
            console.error("Error fetching club events:", err);
        } finally {
            setLoadingEvents(false);
        }
    };

    useEffect(() => {
        fetchClubData();
        fetchClubEventsData();
    }, [id]);

    const handleJoinClub = async () => {
        if (!user) return;
        setJoinLoading(true);
        setErrorMsg("");
        setSuccessMsg("");

        try {
            const res = await addClubMember(id, { userId });
            if (res.data && res.data.success) {
                setSuccessMsg("You have successfully joined the club!");
                // Re-fetch club details to show updated member count
                const updatedClubRes = await getClub(id);
                if (updatedClubRes.data && updatedClubRes.data.success) {
                    setClub(updatedClubRes.data.club);
                }
                // Re-fetch current user profile to update Context memberships
                const meRes = await getMe();
                if (meRes.data && meRes.data.success) {
                    setUser(meRes.data.user);
                }
            } else {
                setErrorMsg("Failed to join club. Please try again.");
            }
        } catch (err) {
            console.error("Error joining club:", err);
            setErrorMsg(err.response?.data?.message || "Something went wrong while joining the club.");
        } finally {
            setJoinLoading(false);
        }
    };

    const handleLeaveClub = async () => {
        if (!user) return;
        setLeaveLoading(true);
        setErrorMsg("");
        setSuccessMsg("");

        try {
            const res = await removeClubMember(id, userId);
            if (res.data && res.data.success) {
                setSuccessMsg("You have left the club successfully.");
                // Re-fetch club details to show updated member count
                const updatedClubRes = await getClub(id);
                if (updatedClubRes.data && updatedClubRes.data.success) {
                    setClub(updatedClubRes.data.club);
                }
                // Re-fetch current user profile to update Context memberships
                const meRes = await getMe();
                if (meRes.data && meRes.data.success) {
                    setUser(meRes.data.user);
                }
            } else {
                setErrorMsg("Failed to leave club. Please try again.");
            }
        } catch (err) {
            console.error("Error leaving club:", err);
            setErrorMsg(err.response?.data?.message || "Something went wrong while leaving the club.");
        } finally {
            setLeaveLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-surface-950 text-white flex flex-col relative overflow-x-hidden">
                <Navbar />
                <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-32 pb-24 relative z-10 flex items-center justify-center">
                    <div className="flex flex-col items-center gap-4">
                        <svg className="animate-spin h-8 w-8 text-primary-500" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth={4} />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                        </svg>
                        <p className="text-sm text-surface-200/50">Loading club details...</p>
                    </div>
                </main>
                <Footer />
            </div>
        );
    }

    if (error || !club) {
        return (
            <div className="min-h-screen bg-surface-950 text-white flex flex-col relative overflow-x-hidden">
                <Navbar />
                <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-32 pb-24 relative z-10 flex items-center justify-center">
                    <div className="max-w-md mx-auto text-center p-6 bg-red-500/10 border border-red-500/20 rounded-2xl">
                        <h3 className="text-lg font-bold text-red-400 mb-2">Error Loading Club</h3>
                        <p className="text-sm text-surface-200/60 mb-6">{error || "Club not found."}</p>
                        <Link to="/clubs" className="px-5 py-2.5 bg-white/5 hover:bg-white/10 text-white text-xs font-semibold rounded-xl border border-white/10 transition-all">
                            Back to Clubs
                        </Link>
                    </div>
                </main>
                <Footer />
            </div>
        );
    }

    const cat = club.category || "other";
    const avatarColor = categoryAvatarColors[cat] || categoryAvatarColors.other;
    const isMember = Array.isArray(club.members) && club.members.some((m) => m._id === userId || m === userId);
    const isAdvisor = club.advisor?._id === userId || club.advisor === userId;
    const isAdmin = user?.role === "admin";
    const isStudent = user?.role === "student";

    const isApproved = club.isApproved || club.approvalStatus === "approved";
    if (!isApproved && !isAdmin && !isAdvisor) {
        return (
            <div className="min-h-screen bg-surface-950 text-white flex flex-col relative overflow-x-hidden">
                <Navbar />
                <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-32 pb-24 relative z-10 flex items-center justify-center">
                    <div className="max-w-md mx-auto text-center p-6 bg-red-500/10 border border-red-500/20 rounded-2xl animate-fadeIn">
                        <h3 className="text-lg font-bold text-red-400 mb-2">Access Denied</h3>
                        <p className="text-sm text-surface-200/60 mb-6">This club is currently awaiting administrative approval.</p>
                        <Link to="/clubs" className="px-5 py-2.5 bg-white/5 hover:bg-white/10 text-white text-xs font-semibold rounded-xl border border-white/10 transition-all">
                            Back to Clubs
                        </Link>
                    </div>
                </main>
                <Footer />
            </div>
        );
    }

    const memberList = Array.isArray(club.members) ? club.members : [];


    return (
        <div className="min-h-screen bg-surface-950 text-white flex flex-col relative overflow-x-hidden">
            {/* Background elements */}
            <div className="absolute inset-0 pointer-events-none z-0">
                <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary-600/5 rounded-full blur-[128px]" />
                <div className="absolute top-1/3 right-1/4 w-96 h-96 bg-purple-600/5 rounded-full blur-[128px]" />
            </div>

            <Navbar />

            <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-32 pb-24 relative z-10">
                
                {/* Header Section */}
                <div className="mb-12">
                    <Link to="/clubs" className="inline-flex items-center gap-2 text-xs font-semibold text-primary-400 hover:text-primary-300 transition-colors uppercase tracking-wider mb-6">
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                        </svg>
                        Back to Clubs
                    </Link>

                    <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 bg-white/[0.02] border border-white/[0.06] rounded-3xl p-8 backdrop-blur-sm">
                        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
                            {club.logo ? (
                                <img
                                    src={club.logo}
                                    alt={club.name}
                                    className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover border border-white/10"
                                    onError={(e) => {
                                        e.target.onerror = null;
                                        e.target.style.display = "none";
                                        const placeholder = e.target.nextSibling;
                                        if (placeholder) placeholder.style.display = "flex";
                                    }}
                                />
                            ) : null}
                            <div
                                className={`w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-gradient-to-br ${avatarColor} flex items-center justify-center text-3xl font-bold border border-white/5 shrink-0`}
                                style={{ display: club.logo ? "none" : "flex" }}
                            >
                                {club.name?.charAt(0) || "C"}
                            </div>

                            <div className="space-y-3">
                                <h1 className="text-2xl sm:text-3xl font-extrabold text-white leading-tight">
                                    {club.name}
                                </h1>
                                <div className="flex flex-wrap gap-2">
                                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider ${
                                        categoryBadgeColors[cat] || categoryBadgeColors.other
                                    }`}>
                                        {cat}
                                    </span>
                                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-white/10 text-white border border-white/10">
                                        {memberList.length} member{memberList.length !== 1 ? "s" : ""}
                                    </span>
                                    {(!isApproved || club.approvalStatus !== "approved") && (
                                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-medium border ${
                                            (club.approvalStatus === "rejected")
                                                ? "bg-rose-500/10 text-rose-400 border-rose-500/20"
                                                : "bg-amber-500/10 text-amber-400 border-amber-500/20"
                                        }`}>
                                            {club.approvalStatus === "rejected" ? "Rejected" : "Pending Approval"}
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Join / Status Actions */}
                        <div className="w-full md:w-auto flex flex-col items-stretch sm:items-start gap-3">
                            {errorMsg && (
                                <p className="text-xs text-red-400 font-semibold">{errorMsg}</p>
                            )}
                            {successMsg && (
                                <p className="text-xs text-green-400 font-semibold">{successMsg}</p>
                            )}

                             {isAdvisor ? (
                                <span className="px-6 py-3 text-center text-xs font-semibold uppercase tracking-wider text-surface-200/50 bg-white/5 border border-white/10 rounded-xl">
                                    You manage this club
                                </span>
                            ) : isMember ? (
                                <div className="flex flex-col sm:flex-row gap-3">
                                    <span className="inline-flex items-center justify-center gap-1.5 px-6 py-3 text-center text-xs font-semibold uppercase tracking-wider text-green-400 bg-green-500/10 border border-green-500/20 rounded-xl">
                                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                        </svg>
                                        Joined Member
                                    </span>
                                    {isStudent && (
                                        <button
                                            onClick={handleLeaveClub}
                                            disabled={leaveLoading}
                                            className="px-6 py-3 text-center text-xs font-bold uppercase tracking-wider text-white bg-rose-600 hover:bg-rose-500 rounded-xl transition-all duration-200 border border-rose-500/20 hover:border-rose-500/40 shadow-lg shadow-rose-500/10 hover:shadow-rose-500/20 cursor-pointer disabled:opacity-50 shrink-0"
                                        >
                                            {leaveLoading ? "Leaving..." : "Leave Club"}
                                        </button>
                                    )}
                                </div>
                            ) : isStudent ? (
                                <button
                                    onClick={handleJoinClub}
                                    disabled={joinLoading}
                                    className="px-8 py-3.5 text-center text-xs font-bold uppercase tracking-wider text-white bg-primary-600 hover:bg-primary-500 rounded-xl transition-all duration-200 border border-primary-500/20 hover:border-primary-500/40 shadow-lg shadow-primary-500/10 hover:shadow-primary-500/20 cursor-pointer disabled:opacity-50 shrink-0"
                                >
                                    {joinLoading ? "Joining..." : "Join Club"}
                                </button>
                            ) : isAdmin ? (
                                <span className="px-6 py-3 text-center text-xs font-semibold uppercase tracking-wider text-surface-200/50 bg-white/5 border border-white/10 rounded-xl">
                                    Administrator Access
                                </span>
                            ) : (
                                <span className="px-6 py-3 text-center text-xs font-semibold uppercase tracking-wider text-surface-200/40 bg-white/5 border border-white/10 rounded-xl">
                                    Faculty View
                                </span>
                            )}
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
                    
                    {/* Left/Middle area: Info & Events */}
                    <div className="lg:col-span-2 space-y-8">
                        {/* Club Info details */}
                        <div className="bg-white/[0.02] border border-white/[0.06] rounded-3xl p-6 sm:p-8 space-y-6">
                            <h2 className="text-xl font-bold text-white">About the Club</h2>
                            <p className="text-sm text-surface-200/60 leading-relaxed whitespace-pre-wrap">
                                {club.description || "No description provided for this club yet."}
                            </p>

                            {/* Social Links */}
                            {club.socialLinks && (club.socialLinks.website || club.socialLinks.instagram || club.socialLinks.linkedin) && (
                                <div className="pt-6 border-t border-white/[0.06] space-y-3">
                                    <h3 className="text-xs font-semibold uppercase tracking-wider text-surface-200/40">Connect With Us</h3>
                                    <div className="flex gap-4">
                                        {club.socialLinks.website && (
                                            <a href={club.socialLinks.website} target="_blank" rel="noopener noreferrer" className="text-sm text-primary-400 hover:text-primary-300 transition-colors">
                                                Website
                                            </a>
                                        )}
                                        {club.socialLinks.instagram && (
                                            <a href={club.socialLinks.instagram} target="_blank" rel="noopener noreferrer" className="text-sm text-primary-400 hover:text-primary-300 transition-colors">
                                                Instagram
                                            </a>
                                        )}
                                        {club.socialLinks.linkedin && (
                                            <a href={club.socialLinks.linkedin} target="_blank" rel="noopener noreferrer" className="text-sm text-primary-400 hover:text-primary-300 transition-colors">
                                                LinkedIn
                                            </a>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Linked Events */}
                        <div className="bg-white/[0.02] border border-white/[0.06] rounded-3xl p-6 sm:p-8 space-y-6">
                            <h2 className="text-xl font-bold text-white">Upcoming Events</h2>

                            {loadingEvents ? (
                                <div className="space-y-4">
                                    {[1, 2].map((i) => (
                                        <div key={i} className="animate-pulse h-20 bg-white/[0.02] border border-white/[0.04] rounded-xl" />
                                    ))}
                                </div>
                            ) : events.length === 0 ? (
                                <div className="text-center py-8">
                                    <p className="text-sm text-surface-200/40 font-medium">No upcoming events scheduled</p>
                                    <p className="text-xs text-surface-200/20 mt-1">Check back later for updates</p>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {events.map((event) => (
                                        <div
                                            key={event._id}
                                            className="group flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 bg-white/[0.01] hover:bg-white/[0.03] border border-white/[0.04] hover:border-white/[0.08] rounded-2xl transition-all duration-200"
                                        >
                                            <div className="min-w-0 flex-1 space-y-1">
                                                <h3 className="text-sm font-semibold text-white group-hover:text-primary-300 transition-colors truncate">
                                                    {event.title}
                                                </h3>
                                                <div className="flex flex-wrap items-center gap-3 text-xs text-surface-200/40">
                                                    <span>{formatDate(event.date)}</span>
                                                    <span>·</span>
                                                    <span>{event.startTime || "TBD"}</span>
                                                    <span>·</span>
                                                    <span className="capitalize">{event.mode || "offline"}</span>
                                                </div>
                                            </div>

                                            <Link
                                                to={`/events/${event._id}`}
                                                className="px-4 py-2 text-center text-xs font-semibold text-white bg-white/5 hover:bg-white/10 rounded-xl border border-white/10 hover:border-white/20 transition-all shrink-0 w-fit"
                                            >
                                                Details
                                            </Link>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Right side area: Advisor & Members list */}
                    <div className="space-y-8">
                        {/* Advisor Info */}
                        {club.advisor && (
                            <div className="bg-white/[0.02] border border-white/[0.06] rounded-3xl p-6 space-y-6">
                                <h3 className="text-xs font-semibold uppercase tracking-wider text-surface-200/40">Club Faculty Advisor</h3>
                                <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-500/20 to-accent-500/20 flex items-center justify-center text-lg font-bold text-primary-300 shrink-0 border border-white/5">
                                        {club.advisor.name?.charAt(0)?.toUpperCase() || "C"}
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-sm font-bold text-white truncate">{club.advisor.name}</p>
                                        <p className="text-xs text-surface-200/40 truncate">{club.advisor.email}</p>
                                        {club.advisor.department && (
                                            <p className="text-[10px] text-surface-200/30 uppercase mt-0.5 truncate">{club.advisor.department}</p>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Members count / list */}
                        <div className="bg-white/[0.02] border border-white/[0.06] rounded-3xl p-6 space-y-6">
                            <div className="flex items-center justify-between">
                                <h3 className="text-xs font-semibold uppercase tracking-wider text-surface-200/40">Members list</h3>
                                <span className="text-xs text-surface-200/30 font-medium">
                                    {memberList.length} total
                                </span>
                            </div>

                            {(isAdvisor || isAdmin) && (
                                <Link
                                    to={`/faculty/clubs/${club._id}/members`}
                                    className="w-full text-center py-2.5 bg-primary-600 hover:bg-primary-500 text-white text-xs font-semibold rounded-xl border border-primary-500/20 shadow-md transition-all duration-200 block"
                                >
                                    Detailed Members List
                                </Link>
                            )}

                            {memberList.length === 0 ? (
                                <p className="text-xs text-surface-200/30 text-center py-4">No members yet. Be the first to join!</p>
                            ) : (
                                <div className="space-y-3 max-h-[250px] overflow-y-auto pr-1">
                                    {memberList.map((member) => (
                                        <div key={member._id || member} className="flex items-center gap-3">
                                            <div className="w-8 h-8 rounded-lg bg-white/[0.03] border border-white/[0.06] flex items-center justify-center text-xs font-bold text-surface-200/50">
                                                {member.name?.charAt(0)?.toUpperCase() || "M"}
                                            </div>
                                            <div className="min-w-0">
                                                <p className="text-xs font-semibold text-white truncate">{member.name || "Member"}</p>
                                                {member.department && (
                                                    <p className="text-[9px] text-surface-200/30 capitalize truncate">
                                                        {member.department} {member.year ? `· Year ${member.year}` : ""}
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                </div>
            </main>

            <Footer />
        </div>
    );
};

export default ClubDetails;
