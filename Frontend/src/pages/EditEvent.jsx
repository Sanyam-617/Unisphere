import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Navbar from "../components/Navbar/Navbar";
import Footer from "../components/Footer/Footer";
import { useAuth } from "../context/AuthContext";
import { getEvent, updateEvent, getClubs } from "../api";

const CATEGORIES = [
    { value: "technical", label: "Technical" },
    { value: "cultural", label: "Cultural" },
    { value: "sports", label: "Sports" },
    { value: "social", label: "Social" },
    { value: "academic", label: "Academic" },
    { value: "other", label: "Other" },
];

const TYPES = [
    { value: "event", label: "General Event" },
    { value: "workshop", label: "Workshop" },
    { value: "seminar", label: "Seminar" },
    { value: "webinar", label: "Webinar" },
    { value: "meetup", label: "Meetup" },
];

const MODES = [
    { value: "offline", label: "Offline (In-Person)" },
    { value: "online", label: "Online (Virtual)" },
    { value: "hybrid", label: "Hybrid" },
];

const formatDateForInput = (dateStr) => {
    if (!dateStr) return "";
    try {
        return new Date(dateStr).toISOString().split("T")[0];
    } catch (e) {
        return "";
    }
};

const EditEvent = () => {
    const { id } = useParams();
    const { user } = useAuth();
    const navigate = useNavigate();

    const [clubs, setClubs] = useState([]);
    const [loadingData, setLoadingData] = useState(true);
    const [submitLoading, setSubmitLoading] = useState(false);
    const [successMsg, setSuccessMsg] = useState("");
    const [errorMsg, setErrorMsg] = useState("");
    const [isAuthorized, setIsAuthorized] = useState(true);

    // Form fields state
    const [formData, setFormData] = useState({
        title: "",
        description: "",
        category: "technical",
        type: "event",
        mode: "offline",
        date: "",
        startTime: "",
        endTime: "",
        venue: "",
        meetingLink: "",
        capacity: 0,
        club: "",
        banner: "",
        registrationDeadline: "",
    });

    const [errors, setErrors] = useState({});
    const [imageMode, setImageMode] = useState("upload"); // "upload" | "url"
    const [fileName, setFileName] = useState("");

    // Load event data and clubs list on mount
    useEffect(() => {
        const loadPageData = async () => {
            try {
                setLoadingData(true);
                setErrorMsg("");

                // 1. Fetch event details
                const eventRes = await getEvent(id);
                if (!eventRes.data || !eventRes.data.success) {
                    setErrorMsg("Failed to load event details.");
                    setLoadingData(false);
                    return;
                }
                const eventData = eventRes.data.event;

                // 2. Authorize: user must be admin or the event organizer
                const organizerId = eventData.organizer?._id || eventData.organizer;
                if (user?.role !== "admin" && organizerId !== user?.id && organizerId !== user?._id) {
                    setIsAuthorized(false);
                    setLoadingData(false);
                    return;
                }

                // 3. Set form states
                setFormData({
                    title: eventData.title || "",
                    description: eventData.description || "",
                    category: eventData.category || "technical",
                    type: eventData.type || "event",
                    mode: eventData.mode || "offline",
                    date: formatDateForInput(eventData.date),
                    startTime: eventData.startTime || "",
                    endTime: eventData.endTime || "",
                    venue: eventData.venue || "",
                    meetingLink: eventData.meetingLink || "",
                    capacity: eventData.capacity || 0,
                    club: eventData.club?._id || eventData.club || "",
                    banner: eventData.banner || "",
                    registrationDeadline: formatDateForInput(eventData.registrationDeadline),
                });

                // Set image selector tab based on existing banner content type
                if (eventData.banner) {
                    const isBase64 = eventData.banner.startsWith("data:");
                    setImageMode(isBase64 ? "upload" : "url");
                    if (isBase64) {
                        setFileName("current_event_banner.png");
                    }
                }

                // 4. Fetch clubs for selection
                const clubsRes = await getClubs({ limit: 100 });
                if (clubsRes.data && clubsRes.data.success) {
                    const allClubs = clubsRes.data.clubs || [];
                    if (user?.role === "admin") {
                        setClubs(allClubs);
                    } else {
                        // Filter clubs advised by the current user
                        const myClubs = allClubs.filter(
                            (c) => c.advisor?._id === user?.id || 
                                   c.advisor?._id === user?._id ||
                                   c.advisor === user?.id || 
                                   c.advisor === user?._id
                        );
                        setClubs(myClubs);
                    }
                }
            } catch (err) {
                console.error("Failed to load edit page details:", err);
                setErrorMsg("Error loading details. Please check connection.");
            } finally {
                setLoadingData(false);
            }
        };

        if (user && id) {
            loadPageData();
        }
    }, [id, user]);

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));
        // Clear error field when user types
        if (errors[name]) {
            setErrors((prev) => ({
                ...prev,
                [name]: "",
            }));
        }
    };

    const handleImageFileChange = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        if (file.size > 3 * 1024 * 1024) {
            setErrors((prev) => ({
                ...prev,
                banner: "Image size must be less than 3MB",
            }));
            return;
        }

        setFileName(file.name);
        const reader = new FileReader();
        reader.onloadend = () => {
            setFormData((prev) => ({
                ...prev,
                banner: reader.result,
            }));
            setErrors((prev) => ({
                ...prev,
                banner: "",
            }));
        };
        reader.readAsDataURL(file);
    };

    const handleRemoveImage = () => {
        setFileName("");
        setFormData((prev) => ({
            ...prev,
            banner: "",
        }));
    };

    const validateForm = () => {
        const tempErrors = {};
        if (!formData.title.trim()) tempErrors.title = "Event title is required";
        if (!formData.description.trim()) tempErrors.description = "Description is required";
        if (!formData.date) tempErrors.date = "Date is required";
        if (!formData.startTime) tempErrors.startTime = "Start time is required";
        if (!formData.venue.trim()) tempErrors.venue = "Venue location is required";

        if (formData.mode !== "offline" && !formData.meetingLink.trim()) {
            tempErrors.meetingLink = "Meeting link is required for online/hybrid events";
        }

        if (formData.capacity < 0) {
            tempErrors.capacity = "Capacity cannot be negative";
        }

        setErrors(tempErrors);
        return Object.keys(tempErrors).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setErrorMsg("");
        setSuccessMsg("");

        if (!validateForm()) {
            setErrorMsg("Please correct the validation errors below.");
            return;
        }

        setSubmitLoading(true);
        try {
            const submitData = {
                ...formData,
                capacity: parseInt(formData.capacity) || 0,
                club: formData.club || null,
            };

            const res = await updateEvent(id, submitData);
            if (res.data && res.data.success) {
                setSuccessMsg(res.data.message || "Event updated successfully!");
                // Redirect back to event details page after a delay
                setTimeout(() => {
                    navigate(`/events/${id}`);
                }, 2000);
            } else {
                setErrorMsg("Failed to update event. Please try again.");
            }
        } catch (err) {
            console.error("Error updating event:", err);
            setErrorMsg(err.response?.data?.message || "Something went wrong while saving changes.");
        } finally {
            setSubmitLoading(false);
        }
    };

    if (loadingData) {
        return (
            <div className="min-h-screen bg-surface-950 text-white flex flex-col relative">
                <Navbar />
                <main className="flex-1 max-w-4xl mx-auto px-4 pt-32 pb-24 w-full flex items-center justify-center">
                    <div className="flex flex-col items-center gap-4">
                        <svg className="animate-spin h-8 w-8 text-primary-500" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth={4} />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                        </svg>
                        <p className="text-sm text-surface-200/50">Loading event details...</p>
                    </div>
                </main>
                <Footer />
            </div>
        );
    }

    if (!isAuthorized) {
        return (
            <div className="min-h-screen bg-surface-950 text-white flex flex-col relative">
                <Navbar />
                <main className="flex-1 max-w-md mx-auto px-6 pt-32 pb-24 flex flex-col items-center justify-center text-center">
                    <div className="w-16 h-16 rounded-2xl bg-white/[0.02] border border-red-500/20 flex items-center justify-center mb-6 text-red-400">
                        <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                        </svg>
                    </div>
                    <h3 className="text-lg font-bold text-white mb-2">Access Denied</h3>
                    <p className="text-sm text-surface-200/50 leading-relaxed mb-6">
                        You do not have permission to edit this event. Only the hosting faculty or a campus administrator may perform this action.
                    </p>
                    <button
                        type="button"
                        onClick={() => navigate(`/events/${id}`)}
                        className="px-5 py-2.5 bg-white/5 hover:bg-white/10 text-white text-xs font-semibold rounded-xl border border-white/10 hover:border-white/20 transition-all duration-200 cursor-pointer"
                    >
                        Back to Event Details
                    </button>
                </main>
                <Footer />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-surface-950 text-white flex flex-col relative overflow-x-hidden">
            {/* Background elements */}
            <div className="absolute inset-0 pointer-events-none z-0">
                <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary-600/5 rounded-full blur-[128px]" />
                <div className="absolute top-1/3 right-1/4 w-96 h-96 bg-purple-600/5 rounded-full blur-[128px]" />
            </div>

            <Navbar />

            {/* Main Form container */}
            <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-32 pb-24 relative z-10">
                
                {/* Header */}
                <div className="max-w-2xl mx-auto mb-10 text-center">
                    <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
                        Edit{" "}
                        <span className="bg-gradient-to-r from-primary-400 via-primary-300 to-purple-400 bg-clip-text text-transparent">
                            Event Details
                        </span>
                    </h1>
                    <p className="mt-2 text-sm text-surface-200/60">
                        Modify logistics, categories, details, or banner image. Updated details will save immediately.
                    </p>
                </div>

                {/* Form Card */}
                <div className="max-w-2xl mx-auto bg-white/[0.02] border border-white/[0.06] rounded-3xl p-8 shadow-xl shadow-black/10">
                    
                    {/* Status Banners */}
                    {errorMsg && (
                        <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-2xl text-red-400 text-sm font-semibold flex items-center gap-3">
                            <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                            </svg>
                            {errorMsg}
                        </div>
                    )}

                    {successMsg && (
                        <div className="mb-6 p-4 bg-green-500/10 border border-green-500/20 rounded-2xl text-green-400 text-sm font-semibold flex items-center gap-3">
                            <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            {successMsg} Redirecting you back to event details...
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-6">
                        
                        {/* Event Title */}
                        <div className="space-y-2">
                            <label className="text-xs font-semibold uppercase tracking-wider text-surface-200/50">
                                Event Title *
                            </label>
                            <input
                                type="text"
                                name="title"
                                value={formData.title}
                                onChange={handleInputChange}
                                placeholder="e.g. AI & Machine Learning Workshop"
                                className={`w-full px-4 py-3 bg-white/[0.03] border rounded-2xl text-sm placeholder-surface-200/30 text-white focus:outline-none focus:ring-2 transition-all ${
                                    errors.title
                                        ? "border-red-500/40 focus:ring-red-500/20"
                                        : "border-white/10 focus:border-primary-500 focus:ring-primary-500/20"
                                }`}
                            />
                            {errors.title && (
                                <p className="text-xs text-red-400 font-semibold">{errors.title}</p>
                            )}
                        </div>

                        {/* Description */}
                        <div className="space-y-2">
                            <label className="text-xs font-semibold uppercase tracking-wider text-surface-200/50">
                                Event Description *
                            </label>
                            <textarea
                                name="description"
                                value={formData.description}
                                onChange={handleInputChange}
                                rows={5}
                                placeholder="Describe the topics covered, who should attend, prerequisites, and schedules..."
                                className={`w-full px-4 py-3 bg-white/[0.03] border rounded-2xl text-sm placeholder-surface-200/30 text-white focus:outline-none focus:ring-2 transition-all resize-none ${
                                    errors.description
                                        ? "border-red-500/40 focus:ring-red-500/20"
                                        : "border-white/10 focus:border-primary-500 focus:ring-primary-500/20"
                                }`}
                            />
                            {errors.description && (
                                <p className="text-xs text-red-400 font-semibold">{errors.description}</p>
                            )}
                        </div>

                        {/* Two column layouts */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            
                            {/* Category */}
                            <div className="space-y-2">
                                <label className="text-xs font-semibold uppercase tracking-wider text-surface-200/50">
                                    Category
                                </label>
                                <select
                                    name="category"
                                    value={formData.category}
                                    onChange={handleInputChange}
                                    className="w-full px-4 py-3 bg-surface-900 border border-white/10 focus:border-primary-500 rounded-2xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20 transition-all cursor-pointer"
                                >
                                    {CATEGORIES.map((cat) => (
                                        <option key={cat.value} value={cat.value} className="bg-surface-950">
                                            {cat.label}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {/* Type */}
                            <div className="space-y-2">
                                <label className="text-xs font-semibold uppercase tracking-wider text-surface-200/50">
                                    Event Type
                                </label>
                                <select
                                    name="type"
                                    value={formData.type}
                                    onChange={handleInputChange}
                                    className="w-full px-4 py-3 bg-surface-900 border border-white/10 focus:border-primary-500 rounded-2xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20 transition-all cursor-pointer"
                                >
                                    {TYPES.map((t) => (
                                        <option key={t.value} value={t.value} className="bg-surface-950">
                                            {t.label}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {/* Date */}
                            <div className="space-y-2">
                                <label className="text-xs font-semibold uppercase tracking-wider text-surface-200/50">
                                    Date *
                                </label>
                                <input
                                    type="date"
                                    name="date"
                                    value={formData.date}
                                    onChange={handleInputChange}
                                    className={`w-full px-4 py-3 bg-surface-900 border rounded-2xl text-sm text-white focus:outline-none focus:ring-2 transition-all cursor-pointer ${
                                        errors.date
                                            ? "border-red-500/40 focus:ring-red-500/20"
                                            : "border-white/10 focus:border-primary-500 focus:ring-primary-500/20"
                                    }`}
                                />
                                {errors.date && (
                                    <p className="text-xs text-red-400 font-semibold">{errors.date}</p>
                                )}
                            </div>

                            {/* Start Time */}
                            <div className="space-y-2">
                                <label className="text-xs font-semibold uppercase tracking-wider text-surface-200/50">
                                    Start Time *
                                </label>
                                <input
                                    type="time"
                                    name="startTime"
                                    value={formData.startTime}
                                    onChange={handleInputChange}
                                    className={`w-full px-4 py-3 bg-surface-900 border rounded-2xl text-sm text-white focus:outline-none focus:ring-2 transition-all cursor-pointer ${
                                        errors.startTime
                                            ? "border-red-500/40 focus:ring-red-500/20"
                                            : "border-white/10 focus:border-primary-500 focus:ring-primary-500/20"
                                    }`}
                                />
                                {errors.startTime && (
                                    <p className="text-xs text-red-400 font-semibold">{errors.startTime}</p>
                                )}
                            </div>

                            {/* End Time */}
                            <div className="space-y-2">
                                <label className="text-xs font-semibold uppercase tracking-wider text-surface-200/50">
                                    End Time
                                </label>
                                <input
                                    type="time"
                                    name="endTime"
                                    value={formData.endTime}
                                    onChange={handleInputChange}
                                    className="w-full px-4 py-3 bg-surface-900 border border-white/10 focus:border-primary-500 rounded-2xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20 transition-all cursor-pointer"
                                />
                            </div>

                            {/* Mode */}
                            <div className="space-y-2">
                                <label className="text-xs font-semibold uppercase tracking-wider text-surface-200/50">
                                    Mode
                                </label>
                                <select
                                    name="mode"
                                    value={formData.mode}
                                    onChange={handleInputChange}
                                    className="w-full px-4 py-3 bg-surface-900 border border-white/10 focus:border-primary-500 rounded-2xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20 transition-all cursor-pointer"
                                >
                                    {MODES.map((m) => (
                                        <option key={m.value} value={m.value} className="bg-surface-950">
                                            {m.label}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {/* Venue / Location */}
                            <div className="space-y-2">
                                <label className="text-xs font-semibold uppercase tracking-wider text-surface-200/50">
                                    Venue / Location *
                                </label>
                                <input
                                    type="text"
                                    name="venue"
                                    value={formData.venue}
                                    onChange={handleInputChange}
                                    placeholder="e.g. Lab 304 or Zoom Online"
                                    className={`w-full px-4 py-3 bg-white/[0.03] border rounded-2xl text-sm placeholder-surface-200/30 text-white focus:outline-none focus:ring-2 transition-all ${
                                        errors.venue
                                            ? "border-red-500/40 focus:ring-red-500/20"
                                            : "border-white/10 focus:border-primary-500 focus:ring-primary-500/20"
                                    }`}
                                />
                                {errors.venue && (
                                    <p className="text-xs text-red-400 font-semibold">{errors.venue}</p>
                                )}
                            </div>

                            {/* Capacity */}
                            <div className="space-y-2">
                                <label className="text-xs font-semibold uppercase tracking-wider text-surface-200/50">
                                    Max Capacity (0 = Unlimited)
                                </label>
                                <input
                                    type="number"
                                    name="capacity"
                                    value={formData.capacity}
                                    onChange={handleInputChange}
                                    min="0"
                                    className={`w-full px-4 py-3 bg-white/[0.03] border rounded-2xl text-sm text-white focus:outline-none focus:ring-2 transition-all ${
                                        errors.capacity
                                            ? "border-red-500/40 focus:ring-red-500/20"
                                            : "border-white/10 focus:border-primary-500 focus:ring-primary-500/20"
                                    }`}
                                />
                                {errors.capacity && (
                                    <p className="text-xs text-red-400 font-semibold">{errors.capacity}</p>
                                )}
                            </div>

                            {/* Associated Club */}
                            <div className="space-y-2">
                                <label className="text-xs font-semibold uppercase tracking-wider text-surface-200/50">
                                    Associated Club (Optional)
                                </label>
                                <select
                                    name="club"
                                    value={formData.club}
                                    onChange={handleInputChange}
                                    className="w-full px-4 py-3 bg-surface-900 border border-white/10 focus:border-primary-500 rounded-2xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20 transition-all cursor-pointer"
                                >
                                    <option value="" className="bg-surface-950">None (Independent Event)</option>
                                    {clubs.map((c) => (
                                        <option key={c._id} value={c._id} className="bg-surface-950">
                                            {c.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {/* Registration Deadline */}
                            <div className="space-y-2">
                                <label className="text-xs font-semibold uppercase tracking-wider text-surface-200/50">
                                    Registration Deadline
                                </label>
                                <input
                                    type="date"
                                    name="registrationDeadline"
                                    value={formData.registrationDeadline}
                                    onChange={handleInputChange}
                                    className="w-full px-4 py-3 bg-surface-900 border border-white/10 focus:border-primary-500 rounded-2xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20 transition-all cursor-pointer"
                                />
                            </div>

                        </div>

                        {/* Meeting Link (Only shown for online / hybrid) */}
                        {(formData.mode === "online" || formData.mode === "hybrid") && (
                            <div className="space-y-2">
                                <label className="text-xs font-semibold uppercase tracking-wider text-surface-200/50">
                                    Meeting Link *
                                </label>
                                <input
                                    type="text"
                                    name="meetingLink"
                                    value={formData.meetingLink}
                                    onChange={handleInputChange}
                                    placeholder="e.g. https://zoom.us/j/123456789"
                                    className={`w-full px-4 py-3 bg-white/[0.03] border rounded-2xl text-sm placeholder-surface-200/30 text-white focus:outline-none focus:ring-2 transition-all ${
                                        errors.meetingLink
                                            ? "border-red-500/40 focus:ring-red-500/20"
                                            : "border-white/10 focus:border-primary-500 focus:ring-primary-500/20"
                                    }`}
                                />
                                {errors.meetingLink && (
                                    <p className="text-xs text-red-400 font-semibold">{errors.meetingLink}</p>
                                )}
                            </div>
                        )}

                        {/* Event Image Upload / URL */}
                        <div className="space-y-4 pt-4 border-t border-white/[0.06]">
                            <div className="flex items-center justify-between">
                                <label className="text-xs font-semibold uppercase tracking-wider text-surface-200/50">
                                    Event Banner Image
                                </label>
                                <div className="flex items-center bg-white/[0.04] border border-white/[0.08] rounded-lg p-0.5">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setImageMode("upload");
                                            handleRemoveImage();
                                        }}
                                        className={`px-3 py-1 text-xs font-medium rounded-md transition-all cursor-pointer ${
                                            imageMode === "upload"
                                                ? "bg-primary-600 text-white"
                                                : "text-surface-200/50 hover:text-surface-200"
                                        }`}
                                    >
                                        Upload Image
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setImageMode("url");
                                            handleRemoveImage();
                                        }}
                                        className={`px-3 py-1 text-xs font-medium rounded-md transition-all cursor-pointer ${
                                            imageMode === "url"
                                                ? "bg-primary-600 text-white"
                                                : "text-surface-200/50 hover:text-surface-200"
                                        }`}
                                    >
                                        Image URL
                                    </button>
                                </div>
                            </div>

                            {imageMode === "upload" ? (
                                <div className="space-y-2">
                                    <div className="flex items-center justify-center w-full">
                                        <label className={`flex flex-col items-center justify-center w-full h-44 border-2 border-dashed rounded-2xl cursor-pointer bg-white/[0.01] hover:bg-white/[0.03] transition-all ${
                                            errors.banner ? "border-red-500/40 hover:border-red-500/60" : "border-white/10 hover:border-white/20"
                                        }`}>
                                            <div className="flex flex-col items-center justify-center pt-5 pb-6 text-center px-4">
                                                <svg className="w-8 h-8 mb-3 text-surface-200/40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                                                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 16.5V9.75m0 0l3 3m-3-3l-3 3M6.75 19.5a4.5 4.5 0 01-1.41-8.775 5.25 5.25 0 0110.233-2.33 3 3 0 013.758 3.848A3.752 3.752 0 0118 19.5H6.75z" />
                                                </svg>
                                                <p className="mb-1 text-sm text-surface-200/60 font-semibold">Click to upload image</p>
                                                <p className="text-xs text-surface-200/30">PNG, JPG or WEBP (Max 3MB)</p>
                                                {fileName && <p className="mt-2 text-xs text-primary-400 font-medium truncate max-w-[250px]">{fileName}</p>}
                                            </div>
                                            <input
                                                type="file"
                                                accept="image/*"
                                                onChange={handleImageFileChange}
                                                className="hidden"
                                            />
                                        </label>
                                    </div>
                                    {errors.banner && (
                                        <p className="text-xs text-red-400 font-semibold">{errors.banner}</p>
                                    )}
                                </div>
                            ) : (
                                <div className="space-y-2">
                                    <input
                                        type="text"
                                        name="banner"
                                        value={formData.banner}
                                        onChange={handleInputChange}
                                        placeholder="https://example.com/banner-image.jpg"
                                        className="w-full px-4 py-3 bg-white/[0.03] border border-white/10 focus:border-primary-500 rounded-2xl text-sm placeholder-surface-200/30 text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20 transition-all"
                                    />
                                    {errors.banner && (
                                        <p className="text-xs text-red-400 font-semibold">{errors.banner}</p>
                                    )}
                                </div>
                            )}

                            {/* Live Preview block */}
                            <div>
                                <div className="flex items-center justify-between mb-2">
                                    <span className="text-[10px] uppercase tracking-wider text-surface-200/30 font-bold">Image Preview</span>
                                    {formData.banner && (
                                        <button
                                            type="button"
                                            onClick={handleRemoveImage}
                                            className="text-[10px] text-red-400 hover:text-red-300 font-semibold uppercase tracking-wider cursor-pointer"
                                        >
                                            Remove Image
                                        </button>
                                    )}
                                </div>
                                <div className="h-44 bg-surface-900 border border-white/[0.06] rounded-2xl flex items-center justify-center overflow-hidden relative">
                                    {formData.banner.trim() ? (
                                        <img
                                            src={formData.banner}
                                            alt="Banner Preview"
                                            className="w-full h-full object-cover"
                                            onError={(e) => {
                                                e.target.onerror = null;
                                                e.target.style.display = "none";
                                                const parent = e.target.parentElement;
                                                if (parent) {
                                                    const text = parent.querySelector(".preview-error-msg");
                                                    if (text) text.style.display = "block";
                                                }
                                            }}
                                        />
                                    ) : null}
                                    
                                    {/* Preview Fallbacks */}
                                    <div
                                        className="preview-error-msg text-xs text-red-400/80 font-medium"
                                        style={{ display: "none" }}
                                    >
                                        Failed to load image
                                    </div>
                                    {!formData.banner.trim() && (
                                        <div className="flex flex-col items-center text-surface-200/30">
                                            <svg className="w-8 h-8 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
                                            </svg>
                                            <span className="text-xs">No image specified</span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Submit Actions */}
                        <div className="flex flex-col sm:flex-row items-center gap-4 pt-6 border-t border-white/[0.06]">
                            <button
                                type="submit"
                                disabled={submitLoading}
                                className={`w-full sm:w-auto px-8 py-3.5 text-sm font-semibold text-white bg-primary-600 hover:bg-primary-500 rounded-xl transition-all duration-200 shadow-md shadow-primary-500/10 hover:shadow-primary-500/20 flex items-center justify-center gap-2 cursor-pointer ${
                                    submitLoading ? "opacity-50 cursor-not-allowed" : ""
                                }`}
                            >
                                {submitLoading ? (
                                    <>
                                        <svg className="animate-spin -ml-1 mr-3 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth={4} />
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                        </svg>
                                        Saving Changes...
                                    </>
                                ) : (
                                    "Save Changes"
                                )}
                            </button>
                            <button
                                type="button"
                                onClick={() => navigate(`/events/${id}`)}
                                className="w-full sm:w-auto px-8 py-3.5 text-sm font-semibold text-surface-200 bg-white/5 hover:bg-white/10 rounded-xl border border-white/10 hover:border-white/20 transition-all duration-200 cursor-pointer"
                            >
                                Cancel
                            </button>
                        </div>

                    </form>
                </div>
            </main>

            <Footer />
        </div>
    );
};

export default EditEvent;
