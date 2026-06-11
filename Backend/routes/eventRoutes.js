const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth");
const optionalAuth = require("../middleware/optionalAuth");
const authorize = require("../middleware/authorize");
const {
    createEvent,
    getEvents,
    getUpcomingEvents,
    getEventRecommendations,
    getEvent,
    updateEvent,
    cancelEvent,
    approveEvent,
    rejectEvent,
    getEventRegistrations,
    getEventAnalytics,
    aiEnhanceDescription,
    aiGenerateTags,
    aiSuggestEventDetails,
} = require("../controllers/eventController");

// Public routes (with optional auth for checking event ownership)
router.get("/", optionalAuth, getEvents);
router.get("/upcoming", getUpcomingEvents);

// AI-powered routes (authenticated, event creators)
router.get("/recommendations", auth, getEventRecommendations);
router.post(
    "/ai/enhance-description",
    auth,
    authorize("faculty", "admin"),
    aiEnhanceDescription
);
router.post(
    "/ai/generate-tags",
    auth,
    authorize("faculty", "admin"),
    aiGenerateTags
);
router.post(
    "/ai/suggest",
    auth,
    authorize("faculty", "admin"),
    aiSuggestEventDetails
);

// Event CRUD (must be AFTER static routes like /upcoming, /recommendations)
router.post(
    "/",
    auth,
    authorize("faculty", "admin"),
    createEvent
);
router.get("/:id", optionalAuth, getEvent);
router.put(
    "/:id",
    auth,
    authorize("faculty", "admin"),
    updateEvent
);
router.delete(
    "/:id",
    auth,
    authorize("faculty", "admin"),
    cancelEvent
);

// Admin approval
router.put("/:id/approve", auth, authorize("admin"), approveEvent);
router.put("/:id/reject", auth, authorize("admin"), rejectEvent);

// Event sub-resources
router.get(
    "/:id/registrations",
    auth,
    authorize("faculty", "admin"),
    getEventRegistrations
);
router.get(
    "/:id/analytics",
    auth,
    authorize("faculty", "admin"),
    getEventAnalytics
);

module.exports = router;
