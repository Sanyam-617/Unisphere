const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth");
const {
    submitFeedback,
    getEventFeedback,
} = require("../controllers/feedbackController");

// Public route
router.get("/event/:eventId", getEventFeedback);

// Protected route
router.post("/", auth, submitFeedback);

module.exports = router;
