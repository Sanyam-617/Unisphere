import API from "./axios";

// ─── Auth ────────────────────────────────────────
export const registerUser = (data) => API.post("/auth/register", data);
export const loginUser = (data) => API.post("/auth/login", data);
export const getMe = () => API.get("/auth/me");
export const updateProfile = (data) => API.put("/auth/me", data);
export const changePassword = (data) => API.put("/auth/change-password", data);

// ─── Users (Admin) ───────────────────────────────
export const getUsers = (params) => API.get("/users", { params });
export const getUser = (id) => API.get(`/users/${id}`);
export const changeUserRole = (id, data) => API.put(`/users/${id}/role`, data);
export const approveUser = (id) => API.put(`/users/${id}/approve`);
export const deleteUser = (id) => API.delete(`/users/${id}`);

// ─── Clubs ───────────────────────────────────────
export const getClubs = (params) => API.get("/clubs", { params });
export const getClub = (id) => API.get(`/clubs/${id}`);
export const createClub = (data) => API.post("/clubs", data);
export const updateClub = (id, data) => API.put(`/clubs/${id}`, data);
export const deleteClub = (id) => API.delete(`/clubs/${id}`);
export const approveClub = (id) => API.put(`/clubs/${id}/approve`);
export const rejectClub = (id) => API.put(`/clubs/${id}/reject`);
export const addClubMember = (id, data) => API.post(`/clubs/${id}/members`, data);
export const removeClubMember = (clubId, userId) => API.delete(`/clubs/${clubId}/members/${userId}`);
export const getClubEvents = (id, params) => API.get(`/clubs/${id}/events`, { params });

// ─── Events ──────────────────────────────────────
export const getEvents = (params) => API.get("/events", { params });
export const getUpcomingEvents = (params) => API.get("/events/upcoming", { params });
export const getEventRecommendations = () => API.get("/events/recommendations");
export const getEvent = (id) => API.get(`/events/${id}`);
export const createEvent = (data) => API.post("/events", data);
export const updateEvent = (id, data) => API.put(`/events/${id}`, data);
export const cancelEvent = (id) => API.delete(`/events/${id}`);
export const approveEvent = (id) => API.put(`/events/${id}/approve`);
export const rejectEvent = (id, data) => API.put(`/events/${id}/reject`, data);
export const getEventRegistrations = (id) => API.get(`/events/${id}/registrations`);
export const getEventAnalytics = (id) => API.get(`/events/${id}/analytics`);

// ─── AI ──────────────────────────────────────────
export const aiEnhanceDescription = (data) => API.post("/events/ai/enhance-description", data);
export const aiGenerateTags = (data) => API.post("/events/ai/generate-tags", data);
export const aiSuggestEvent = (data) => API.post("/events/ai/suggest", data);
export const aiSuggestClub = (data) => API.post("/clubs/ai/suggest", data);

// ─── Registrations ───────────────────────────────
export const registerForEvent = (data) => API.post("/registrations", data);
export const getMyRegistrations = (params) => API.get("/registrations/my", { params });
export const getRegistration = (id) => API.get(`/registrations/${id}`);
export const cancelRegistration = (id) => API.delete(`/registrations/${id}`);

// ─── Attendance ──────────────────────────────────
export const verifyAttendance = (data) => API.post("/attendance/verify", data);
export const getEventAttendance = (eventId) => API.get(`/attendance/event/${eventId}`);
export const getMyAttendance = (params) => API.get("/attendance/my", { params });
export const markAttendance = (data) => API.post("/attendance/mark", data);

// ─── Notifications ───────────────────────────────
export const getNotifications = (params) => API.get("/notifications", { params });
export const markNotificationRead = (id) => API.put(`/notifications/${id}/read`);
export const markAllNotificationsRead = () => API.put("/notifications/read-all");

// ─── Feedback ────────────────────────────────────
export const submitFeedback = (data) => API.post("/feedback", data);
export const getEventFeedback = (eventId, params) => API.get(`/feedback/event/${eventId}`, { params });

// ─── Analytics (Admin) ───────────────────────────
export const getDashboardStats = () => API.get("/analytics/dashboard");
export const getAnalyticsEvents = () => API.get("/analytics/events");
export const getAnalyticsClubs = () => API.get("/analytics/clubs");
export const getAIAnalyticsInsights = () => API.get("/analytics/ai-insights");
