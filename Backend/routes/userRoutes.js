const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth");
const authorize = require("../middleware/authorize");
const {
    getUsers,
    getUser,
    changeUserRole,
    approveUser,
    deleteUser,
} = require("../controllers/userController");

// All routes require admin access
router.use(auth, authorize("admin"));

router.get("/", getUsers);
router.get("/:id", getUser);
router.put("/:id/role", changeUserRole);
router.put("/:id/approve", approveUser);
router.delete("/:id", deleteUser);

module.exports = router;
