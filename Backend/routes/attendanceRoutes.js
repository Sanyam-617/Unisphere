const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth");
const authorize = require("../middleware/authorize");
const {
    verifyAttendance,
    getEventAttendance,
    getMyAttendance,
    markAttendance,
} = require("../controllers/attendanceController");

// Protected routes
router.post(
    "/verify",
    auth,
    authorize("faculty", "admin"),
    verifyAttendance
);
router.post(
    "/mark",
    auth,
    authorize("faculty", "admin"),
    markAttendance
);
router.get(
    "/event/:eventId",
    auth,
    authorize("faculty", "admin"),
    getEventAttendance
);
router.get("/my", auth, getMyAttendance);

module.exports = router;
