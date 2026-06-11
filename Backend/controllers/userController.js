const User = require("../models/User");

// @desc    Get all users (with filters & pagination)
// @route   GET /api/v1/users
// @access  Admin
const getUsers = async (req, res, next) => {
    try {
        const {
            role,
            department,
            isApproved,
            search,
            page = 1,
            limit = 20,
        } = req.query;

        // Build filter
        const filter = {};
        if (role) filter.role = role;
        if (department) filter.department = new RegExp(department, "i");
        if (isApproved !== undefined) filter.isApproved = isApproved === "true";
        if (search) {
            filter.$or = [
                { name: new RegExp(search, "i") },
                { email: new RegExp(search, "i") },
            ];
        }

        const skip = (parseInt(page) - 1) * parseInt(limit);

        const [users, total] = await Promise.all([
            User.find(filter)
                .select("-password")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(parseInt(limit)),
            User.countDocuments(filter),
        ]);

        res.status(200).json({
            success: true,
            count: users.length,
            total,
            totalPages: Math.ceil(total / parseInt(limit)),
            currentPage: parseInt(page),
            users,
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get single user by ID
// @route   GET /api/v1/users/:id
// @access  Admin
const getUser = async (req, res, next) => {
    try {
        const user = await User.findById(req.params.id)
            .select("-password")
            .populate("clubMemberships", "name logo category");

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found",
            });
        }

        res.status(200).json({
            success: true,
            user,
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Change user role
// @route   PUT /api/v1/users/:id/role
// @access  Admin
const changeUserRole = async (req, res, next) => {
    try {
        const { role } = req.body;

        const validRoles = ["student", "faculty", "admin"];
        if (!role || !validRoles.includes(role)) {
            return res.status(400).json({
                success: false,
                message: `Invalid role. Must be one of: ${validRoles.join(", ")}`,
            });
        }

        const user = await User.findByIdAndUpdate(
            req.params.id,
            { role },
            { new: true, runValidators: true }
        ).select("-password");

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found",
            });
        }

        res.status(200).json({
            success: true,
            message: `User role updated to '${role}'`,
            user,
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Approve a faculty account
// @route   PUT /api/v1/users/:id/approve
// @access  Admin
const approveUser = async (req, res, next) => {
    try {
        const user = await User.findById(req.params.id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found",
            });
        }

        if (user.isApproved) {
            return res.status(400).json({
                success: false,
                message: "User is already approved",
            });
        }

        user.isApproved = true;
        await user.save();

        res.status(200).json({
            success: true,
            message: `User '${user.name}' has been approved`,
            user,
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Delete (deactivate) a user
// @route   DELETE /api/v1/users/:id
// @access  Admin
const deleteUser = async (req, res, next) => {
    try {
        const user = await User.findById(req.params.id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found",
            });
        }

        // Prevent deleting yourself
        if (user._id.toString() === req.user._id.toString()) {
            return res.status(400).json({
                success: false,
                message: "You cannot delete your own account from here",
            });
        }

        await User.findByIdAndDelete(req.params.id);

        res.status(200).json({
            success: true,
            message: `User '${user.name}' has been deleted`,
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getUsers,
    getUser,
    changeUserRole,
    approveUser,
    deleteUser,
};
