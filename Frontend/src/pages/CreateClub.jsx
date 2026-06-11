import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import Navbar from "../components/Navbar/Navbar";
import Footer from "../components/Footer/Footer";
import { useAuth } from "../context/AuthContext";
import { createClub, aiSuggestClub } from "../api";

const CATEGORIES = [
    { value: "technical", label: "Technical" },
    { value: "cultural", label: "Cultural" },
    { value: "sports", label: "Sports" },
    { value: "social", label: "Social" },
    { value: "academic", label: "Academic" },
    { value: "other", label: "Other" },
];

const CreateClub = () => {
    const { user } = useAuth();
    const navigate = useNavigate();

    const [submitLoading, setSubmitLoading] = useState(false);
    const [successMsg, setSuccessMsg] = useState("");
    const [errorMsg, setErrorMsg] = useState("");

    // AI suggestions state
    const [showAISuggestModal, setShowAISuggestModal] = useState(false);
    const [aiConcept, setAiConcept] = useState("");
    const [aiLoading, setAiLoading] = useState(false);
    const [aiSuggestions, setAiSuggestions] = useState(null);
    const [aiError, setAiError] = useState("");

    const handleGenerateSuggestions = async () => {
        setAiError("");
        if (!aiConcept.trim()) return;

        setAiLoading(true);
        try {
            const res = await aiSuggestClub({ concept: aiConcept });
            if (res.data && res.data.success && res.data.suggestions) {
                setAiSuggestions(res.data.suggestions);
            } else {
                setAiError("Failed to generate suggestions. Please try again.");
            }
        } catch (err) {
            console.error("AI Club Suggest error:", err);
            setAiError("Failed to connect to the AI service.");
        } finally {
            setAiLoading(false);
        }
    };

    const handleApplySuggestions = () => {
        if (!aiSuggestions) return;
        setFormData((prev) => ({
            ...prev,
            name: aiSuggestions.name,
            description: aiSuggestions.description,
            category: aiSuggestions.category,
        }));
        setErrors((prev) => ({
            ...prev,
            name: "",
            description: "",
        }));
        setShowAISuggestModal(false);
        setAiConcept("");
        setAiSuggestions(null);
    };

    // Form fields state
    const [formData, setFormData] = useState({
        name: "",
        description: "",
        category: "technical",
        logo: "",
        website: "",
        instagram: "",
        linkedin: "",
    });

    const [errors, setErrors] = useState({});

    // Redirect mapping based on user role
    const getDashboardPath = () => {
        if (!user) return "/";
        const dashboardMap = {
            admin: "/admin/dashboard",
            faculty: "/faculty/dashboard",
            student: "/student/dashboard",
        };
        return dashboardMap[user.role] || "/faculty/dashboard";
    };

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

    const validateForm = () => {
        const tempErrors = {};
        if (!formData.name.trim()) {
            tempErrors.name = "Club name is required";
        } else if (formData.name.trim().length > 150) {
            tempErrors.name = "Club name cannot exceed 150 characters";
        }

        if (formData.description.trim().length > 2000) {
            tempErrors.description = "Description cannot exceed 2000 characters";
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
            // Nest social links as expected by the backend schema
            const submitData = {
                name: formData.name.trim(),
                description: formData.description.trim(),
                category: formData.category,
                logo: formData.logo.trim(),
                socialLinks: {
                    website: formData.website.trim(),
                    instagram: formData.instagram.trim(),
                    linkedin: formData.linkedin.trim(),
                },
            };

            const res = await createClub(submitData);
            if (res.data && res.data.success) {
                setSuccessMsg(res.data.message || "Club created successfully!");
                
                // Reset form
                setFormData({
                    name: "",
                    description: "",
                    category: "technical",
                    logo: "",
                    website: "",
                    instagram: "",
                    linkedin: "",
                });

                // Redirect to dashboard after a delay
                setTimeout(() => {
                    navigate(getDashboardPath());
                }, 2000);
            } else {
                setErrorMsg("Failed to create club. Please try again.");
            }
        } catch (err) {
            console.error("Error creating club:", err);
            setErrorMsg(err.response?.data?.message || "Something went wrong while submitting the club request.");
        } finally {
            setSubmitLoading(false);
        }
    };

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
                        Create New{" "}
                        <span className="bg-gradient-to-r from-primary-400 via-primary-300 to-purple-400 bg-clip-text text-transparent">
                            Club
                        </span>
                    </h1>
                    <p className="mt-2 text-sm text-surface-200/60">
                        Register a new student club or campus society. Submissions will go through administration approval before listing publicly.
                    </p>
                </div>

                {/* Form Card */}
                <div className="max-w-2xl mx-auto bg-white/[0.02] border border-white/[0.06] rounded-3xl p-8 shadow-xl shadow-black/10 backdrop-blur-sm">
                    
                    {/* Status Banners */}
                    {errorMsg && (
                        <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-2xl text-red-400 text-sm font-semibold flex items-center gap-3 animate-fadeIn">
                            <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                            </svg>
                            {errorMsg}
                        </div>
                    )}

                    {successMsg && (
                        <div className="mb-6 p-4 bg-green-500/10 border border-green-500/20 rounded-2xl text-green-400 text-sm font-semibold flex items-center gap-3 animate-fadeIn">
                            <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            {successMsg} Redirecting you back to your dashboard...
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-6">
                        
                        {/* Club Name */}
                        <div className="space-y-2">
                            <div className="flex items-center justify-between">
                                <label className="text-xs font-semibold uppercase tracking-wider text-surface-200/50">
                                    Club Name *
                                </label>
                                <button
                                    type="button"
                                    onClick={() => setShowAISuggestModal(true)}
                                    className="flex items-center gap-1.5 text-xs text-purple-400 hover:text-purple-300 font-semibold uppercase tracking-wider transition-colors cursor-pointer"
                                >
                                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 21l-.813-5.096L3.096 15.125 8.192 14.33 9 9.234l.808 5.096 5.096.795-5.096.779zM19.5 10.5l-.313-1.961L17.228 8 19.187 7.439 19.5 5.5l.313 1.939L21.772 8l-1.959.539L19.5 10.5z" />
                                    </svg>
                                    Suggest with AI
                                </button>
                            </div>
                            <input
                                type="text"
                                name="name"
                                value={formData.name}
                                onChange={handleInputChange}
                                placeholder="e.g. Google Developer Groups"
                                className={`w-full px-4 py-3 bg-white/[0.03] border rounded-2xl text-sm placeholder-surface-200/30 text-white focus:outline-none focus:ring-2 transition-all ${
                                    errors.name
                                        ? "border-red-500/40 focus:ring-red-500/20"
                                        : "border-white/10 focus:border-primary-500 focus:ring-primary-500/20"
                                }`}
                            />
                            {errors.name && (
                                <p className="text-xs text-red-400 font-semibold">{errors.name}</p>
                            )}
                        </div>

                        {/* Description */}
                        <div className="space-y-2">
                            <label className="text-xs font-semibold uppercase tracking-wider text-surface-200/50">
                                Club Description
                            </label>
                            <textarea
                                name="description"
                                value={formData.description}
                                onChange={handleInputChange}
                                rows={5}
                                placeholder="Describe the mission, activities, schedule, and benefits of joining your club..."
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

                        {/* Two columns layout */}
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

                            {/* Logo Image URL */}
                            <div className="space-y-2">
                                <label className="text-xs font-semibold uppercase tracking-wider text-surface-200/50">
                                    Logo Image URL
                                </label>
                                <input
                                    type="text"
                                    name="logo"
                                    value={formData.logo}
                                    onChange={handleInputChange}
                                    placeholder="https://example.com/club-logo.jpg"
                                    className="w-full px-4 py-3 bg-white/[0.03] border border-white/10 focus:border-primary-500 rounded-2xl text-sm placeholder-surface-200/30 text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20 transition-all"
                                />
                            </div>
                        </div>

                        {/* Social Links Sub-section */}
                        <div className="space-y-4 pt-6 border-t border-white/[0.06]">
                            <h3 className="text-xs font-bold uppercase tracking-wider text-surface-200/40">
                                Social & Contact Links (Optional)
                            </h3>
                            
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                {/* Website */}
                                <div className="space-y-2">
                                    <label className="text-[10px] font-semibold uppercase tracking-wider text-surface-200/35">
                                        Website
                                    </label>
                                    <input
                                        type="text"
                                        name="website"
                                        value={formData.website}
                                        onChange={handleInputChange}
                                        placeholder="https://myclub.com"
                                        className="w-full px-3 py-2.5 bg-white/[0.03] border border-white/10 focus:border-primary-500 rounded-xl text-xs placeholder-surface-200/30 text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20 transition-all"
                                    />
                                </div>

                                {/* Instagram */}
                                <div className="space-y-2">
                                    <label className="text-[10px] font-semibold uppercase tracking-wider text-surface-200/35">
                                        Instagram URL
                                    </label>
                                    <input
                                        type="text"
                                        name="instagram"
                                        value={formData.instagram}
                                        onChange={handleInputChange}
                                        placeholder="https://instagram.com/myclub"
                                        className="w-full px-3 py-2.5 bg-white/[0.03] border border-white/10 focus:border-primary-500 rounded-xl text-xs placeholder-surface-200/30 text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20 transition-all"
                                    />
                                </div>

                                {/* LinkedIn */}
                                <div className="space-y-2">
                                    <label className="text-[10px] font-semibold uppercase tracking-wider text-surface-200/35">
                                        LinkedIn URL
                                    </label>
                                    <input
                                        type="text"
                                        name="linkedin"
                                        value={formData.linkedin}
                                        onChange={handleInputChange}
                                        placeholder="https://linkedin.com/company/myclub"
                                        className="w-full px-3 py-2.5 bg-white/[0.03] border border-white/10 focus:border-primary-500 rounded-xl text-xs placeholder-surface-200/30 text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20 transition-all"
                                    />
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
                                        Submitting...
                                    </>
                                ) : (
                                    "Create Club"
                                )}
                            </button>
                            <button
                                type="button"
                                onClick={() => navigate(getDashboardPath())}
                                className="w-full sm:w-auto px-8 py-3.5 text-sm font-semibold text-surface-200 bg-white/5 hover:bg-white/10 rounded-xl border border-white/10 hover:border-white/20 transition-all duration-200 cursor-pointer"
                            >
                                Cancel
                            </button>
                        </div>

                    </form>
                </div>

                {/* AI Suggestion Modal */}
                {showAISuggestModal && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
                        <div className="bg-surface-900 border border-white/[0.08] rounded-3xl p-6 w-full max-w-lg shadow-2xl relative overflow-hidden">
                            {/* Decorative glow */}
                            <div className="absolute -top-20 -right-20 w-40 h-40 bg-purple-500/10 rounded-full blur-[40px] pointer-events-none" />
                            
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                                    <span className="text-purple-400">✨</span> AI Club Suggestions
                                </h3>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setShowAISuggestModal(false);
                                        setAiConcept("");
                                        setAiSuggestions(null);
                                        setAiError("");
                                    }}
                                    className="text-surface-200/50 hover:text-surface-200 text-sm cursor-pointer"
                                >
                                    Close
                                </button>
                            </div>

                            <div className="space-y-4">
                                {!aiSuggestions ? (
                                    <div className="space-y-3">
                                        <p className="text-xs text-surface-200/60 leading-relaxed">
                                            Enter a brief concept or idea of what you want your club to be (e.g. "student club focused on drone racing, building autonomous quadcopters, and competing in state leagues").
                                        </p>
                                        <textarea
                                            value={aiConcept}
                                            onChange={(e) => setAiConcept(e.target.value)}
                                            rows={4}
                                            placeholder="Explain your club concept here..."
                                            className="w-full px-4 py-3 bg-white/[0.03] border border-white/10 rounded-2xl text-sm placeholder-surface-200/30 text-white focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all resize-none"
                                        />
                                        {aiError && (
                                            <p className="text-xs text-red-400 font-semibold">{aiError}</p>
                                        )}
                                        <button
                                            type="button"
                                            disabled={aiLoading || !aiConcept.trim()}
                                            onClick={handleGenerateSuggestions}
                                            className="w-full py-3 bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white text-sm font-semibold rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer"
                                        >
                                            {aiLoading ? (
                                                <>
                                                    <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth={4} />
                                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                                    </svg>
                                                    Generating...
                                                </>
                                            ) : (
                                                "Generate AI Suggestions"
                                            )}
                                        </button>
                                    </div>
                                ) : (
                                    <div className="space-y-4">
                                        <div className="space-y-1">
                                            <span className="text-[10px] font-bold uppercase tracking-wider text-surface-200/40">Suggested Name</span>
                                            <p className="text-sm font-semibold text-white bg-white/[0.02] border border-white/[0.06] rounded-xl px-3 py-2.5">{aiSuggestions.name}</p>
                                        </div>
                                        <div className="grid grid-cols-2 gap-3">
                                            <div className="space-y-1">
                                                <span className="text-[10px] font-bold uppercase tracking-wider text-surface-200/40">Suggested Category</span>
                                                <p className="text-xs font-medium text-purple-300 bg-purple-500/10 border border-purple-500/15 rounded-xl px-3 py-2.5 capitalize">{aiSuggestions.category}</p>
                                            </div>
                                        </div>
                                        <div className="space-y-1">
                                            <span className="text-[10px] font-bold uppercase tracking-wider text-surface-200/40">Suggested Description</span>
                                            <p className="text-xs text-surface-200/70 bg-white/[0.02] border border-white/[0.06] rounded-xl px-3 py-2.5 leading-relaxed">{aiSuggestions.description}</p>
                                        </div>
                                        
                                        <div className="flex items-center gap-3 pt-2">
                                            <button
                                                type="button"
                                                onClick={handleApplySuggestions}
                                                className="flex-1 py-3 bg-purple-600 hover:bg-purple-500 text-white text-sm font-semibold rounded-xl transition-all cursor-pointer"
                                            >
                                                Apply Suggestions
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setAiSuggestions(null)}
                                                className="px-5 py-3 bg-white/5 hover:bg-white/10 border border-white/10 text-white text-sm font-medium rounded-xl transition-all cursor-pointer"
                                            >
                                                Try Again
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </main>

            <Footer />
        </div>
    );
};

export default CreateClub;
