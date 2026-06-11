const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth");
const {
    registerForEvent,
    getMyRegistrations,
    getRegistration,
    cancelRegistration,
} = require("../controllers/registrationController");

// All routes are protected
router.use(auth);

router.post("/", registerForEvent);
router.get("/my", getMyRegistrations);
router.get("/:id", getRegistration);
router.delete("/:id", cancelRegistration);

module.exports = router;
