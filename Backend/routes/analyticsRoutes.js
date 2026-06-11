const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth");
const authorize = require("../middleware/authorize");
const {
    getDashboardStats,
    getEventAnalytics,
    getClubAnalytics,
    getAIInsights,
} = require("../controllers/analyticsController");

// All routes require admin access
router.use(auth, authorize("admin"));

router.get("/dashboard", getDashboardStats);
router.get("/events", getEventAnalytics);
router.get("/clubs", getClubAnalytics);
router.get("/ai-insights", getAIInsights);

module.exports = router;
