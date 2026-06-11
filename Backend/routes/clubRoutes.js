const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth");
const optionalAuth = require("../middleware/optionalAuth");
const authorize = require("../middleware/authorize");
const {
    createClub,
    getClubs,
    getClub,
    updateClub,
    deleteClub,
    approveClub,
    rejectClub,
    addMember,
    removeMember,
    getClubEvents,
    aiSuggestClubDetails,
} = require("../controllers/clubController");

// Public routes (with optional auth for checking ownership/status)
router.get("/", optionalAuth, getClubs);
router.get("/:id", optionalAuth, getClub);
router.get("/:id/events", optionalAuth, getClubEvents);

// Protected routes
router.post("/ai/suggest", auth, authorize("faculty", "admin"), aiSuggestClubDetails);
router.post("/", auth, authorize("faculty", "admin"), createClub);
router.put("/:id", auth, authorize("faculty", "admin"), updateClub);
router.delete("/:id", auth, authorize("admin"), deleteClub);
router.put("/:id/approve", auth, authorize("admin"), approveClub);
router.put("/:id/reject", auth, authorize("admin"), rejectClub);
router.post(
    "/:id/members",
    auth,
    authorize("student", "faculty", "admin"),
    addMember
);
router.delete(
    "/:id/members/:userId",
    auth,
    authorize("student", "faculty", "admin"),
    removeMember
);

module.exports = router;
