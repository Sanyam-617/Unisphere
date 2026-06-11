const Club = require("../models/Club");
const User = require("../models/User");
const Event = require("../models/Event");

// @desc    Create a new club
// @route   POST /api/v1/clubs
// @access  Faculty, Admin
const createClub = async (req, res, next) => {
    try {
        const { name, description, logo, category, socialLinks } = req.body;

        if (!name) {
            return res.status(400).json({
                success: false,
                message: "Club name is required",
            });
        }

        // Check for duplicate name
        const existing = await Club.findOne({ name });
        if (existing) {
            return res.status(400).json({
                success: false,
                message: "A club with this name already exists",
            });
        }

        const club = await Club.create({
            name,
            description,
            logo,
            category: category || "other",
            advisor: req.user._id,
            members: [req.user._id], // advisor is automatically a member
            socialLinks,
            isApproved: req.user.role === "admin", // auto-approve if admin creates it
            approvalStatus: req.user.role === "admin" ? "approved" : "pending",
        });

        // Add club to advisor's memberships
        await User.findByIdAndUpdate(req.user._id, {
            $addToSet: { clubMemberships: club._id },
        });

        res.status(201).json({
            success: true,
            message:
                req.user.role === "admin"
                    ? "Club created and approved"
                    : "Club created — pending admin approval",
            club,
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get all approved clubs (with visibility logic)
// @route   GET /api/v1/clubs
// @access  Public
const getClubs = async (req, res, next) => {
    try {
        const { category, search, page = 1, limit = 20, isApproved, approvalStatus, advisor } = req.query;

        const filter = { isActive: true };

        // Apply visibility rules based on authorization status and roles
        const user = req.user;
        const isAdmin = user && user.role === "admin";
        const isFaculty = user && user.role === "faculty";

        const andClauses = [];

        if (!isAdmin) {
            if (isFaculty) {
                // Faculty can see their own clubs of any status, or others' approved clubs
                andClauses.push({
                    $or: [
                        { advisor: user._id },
                        { approvalStatus: "approved" }
                    ]
                });
            } else {
                // Students and Guests can only see approved clubs
                andClauses.push({
                    approvalStatus: "approved"
                });
            }
        }

        if (andClauses.length > 0) {
            filter.$and = andClauses;
        }

        if (approvalStatus) {
            if (approvalStatus !== "all") {
                filter.approvalStatus = approvalStatus;
            }
        } else if (isApproved !== undefined) {
            filter.isApproved = isApproved === "true";
        } else if (!filter.$and) {
            // Default to approved clubs only if no custom restriction is set
            filter.isApproved = true;
        }

        if (category) filter.category = category;
        if (advisor) filter.advisor = advisor;

        if (search) {
            filter.$or = [
                { name: new RegExp(search, "i") },
                { description: new RegExp(search, "i") },
            ];
        }

        const skip = (parseInt(page) - 1) * parseInt(limit);

        const [clubs, total] = await Promise.all([
            Club.find(filter)
                .populate("advisor", "name email avatar")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(parseInt(limit)),
            Club.countDocuments(filter),
        ]);

        res.status(200).json({
            success: true,
            count: clubs.length,
            total,
            totalPages: Math.ceil(total / parseInt(limit)),
            currentPage: parseInt(page),
            clubs,
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get single club details
// @route   GET /api/v1/clubs/:id
// @access  Public (guests/students restricted to approved clubs)
const getClub = async (req, res, next) => {
    try {
        const club = await Club.findById(req.params.id)
            .populate("advisor", "name email avatar department")
            .populate("members", "name email avatar department year createdAt");

        if (!club) {
            return res.status(404).json({
                success: false,
                message: "Club not found",
            });
        }

        // Restrict non-approved clubs (pending, rejected) to advisor and admin
        const user = req.user;
        const isAdmin = user && user.role === "admin";
        const advisorId = club.advisor && (club.advisor._id || club.advisor);
        const isAdvisor = user && advisorId && advisorId.toString() === user._id.toString();

        if (club.approvalStatus !== "approved") {
            if (!isAdmin && !isAdvisor) {
                return res.status(403).json({
                    success: false,
                    message: "Not authorized to access this club",
                });
            }
        }

        res.status(200).json({
            success: true,
            club,
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Update club info
// @route   PUT /api/v1/clubs/:id
// @access  Faculty (own club), Admin
const updateClub = async (req, res, next) => {
    try {
        let club = await Club.findById(req.params.id);

        if (!club) {
            return res.status(404).json({
                success: false,
                message: "Club not found",
            });
        }

        // Only the advisor of this club or an admin can update
        if (
            club.advisor.toString() !== req.user._id.toString() &&
            req.user.role !== "admin"
        ) {
            return res.status(403).json({
                success: false,
                message: "Not authorized to update this club",
            });
        }

        const allowedFields = [
            "name",
            "description",
            "logo",
            "category",
            "socialLinks",
        ];
        const updates = {};
        allowedFields.forEach((field) => {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        });

        club = await Club.findByIdAndUpdate(req.params.id, updates, {
            new: true,
            runValidators: true,
        });

        res.status(200).json({
            success: true,
            message: "Club updated successfully",
            club,
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Deactivate a club
// @route   DELETE /api/v1/clubs/:id
// @access  Admin
const deleteClub = async (req, res, next) => {
    try {
        const club = await Club.findById(req.params.id);

        if (!club) {
            return res.status(404).json({
                success: false,
                message: "Club not found",
            });
        }

        club.isActive = false;
        await club.save();

        res.status(200).json({
            success: true,
            message: `Club '${club.name}' has been deactivated`,
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Approve a club
// @route   PUT /api/v1/clubs/:id/approve
// @access  Admin
const approveClub = async (req, res, next) => {
    try {
        const club = await Club.findById(req.params.id);

        if (!club) {
            return res.status(404).json({
                success: false,
                message: "Club not found",
            });
        }

        club.isApproved = true;
        club.approvalStatus = "approved";
        await club.save();

        // Notify the advisor
        const Notification = require("../models/Notification");
        try {
            await Notification.create({
                recipient: club.advisor,
                title: "Club Approved",
                message: `Your club "${club.name}" has been approved!`,
                type: "event_approved",
                link: `/clubs/${club._id}`,
            });
        } catch (notifErr) {
            console.error("Failed to notify club advisor:", notifErr.message);
        }

        res.status(200).json({
            success: true,
            message: `Club '${club.name}' has been approved`,
            club,
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Reject a club
// @route   PUT /api/v1/clubs/:id/reject
// @access  Admin
const rejectClub = async (req, res, next) => {
    try {
        const club = await Club.findById(req.params.id);

        if (!club) {
            return res.status(404).json({
                success: false,
                message: "Club not found",
            });
        }

        if (club.approvalStatus === "rejected") {
            return res.status(400).json({
                success: false,
                message: "Club is already rejected",
            });
        }

        club.isApproved = false;
        club.approvalStatus = "rejected";
        await club.save();

        // Notify the advisor
        const Notification = require("../models/Notification");
        try {
            await Notification.create({
                recipient: club.advisor,
                title: "Club Rejected",
                message: `Your club "${club.name}" has been rejected.`,
                type: "event_rejected",
                link: `/faculty/dashboard`,
            });
        } catch (notifErr) {
            console.error("Failed to notify club advisor:", notifErr.message);
        }

        res.status(200).json({
            success: true,
            message: `Club '${club.name}' has been rejected`,
            club,
        });
    } catch (error) {
        next(error);
    }
};


// @desc    Add a member to a club
// @route   POST /api/v1/clubs/:id/members
// @access  Faculty (own club), Admin
const addMember = async (req, res, next) => {
    try {
        const { userId } = req.body;

        if (!userId) {
            return res.status(400).json({
                success: false,
                message: "userId is required",
            });
        }

        const club = await Club.findById(req.params.id);
        if (!club) {
            return res.status(404).json({
                success: false,
                message: "Club not found",
            });
        }

        // Prevent joining if not approved
        if (!club.isApproved && req.user.role === "student") {
            return res.status(400).json({
                success: false,
                message: "Cannot join a club that is not approved",
            });
        }


        // Authorization check
        if (
            club.advisor.toString() !== req.user._id.toString() &&
            req.user.role !== "admin" &&
            !(req.user.role === "student" && userId === req.user._id.toString())
        ) {
            return res.status(403).json({
                success: false,
                message: "Not authorized to manage this club's members",
            });
        }

        // Check if user exists
        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found",
            });
        }

        // Check if already a member
        if (club.members.some((m) => m.toString() === userId.toString())) {
            return res.status(400).json({
                success: false,
                message: "User is already a member of this club",
            });
        }

        // Add member to club
        club.members.push(userId);
        await club.save();

        // Add club to user's memberships
        await User.findByIdAndUpdate(userId, {
            $addToSet: { clubMemberships: club._id },
        });

        // Send notifications
        const Notification = require("../models/Notification");
        try {
            // 1. Notify the student
            await Notification.create({
                recipient: userId,
                title: "Club Joined",
                message: `You have successfully joined the club "${club.name}"!`,
                type: "general",
                link: `/clubs/${club._id}`,
            });

            // 2. Notify the advisor
            if (club.advisor.toString() !== userId.toString()) {
                await Notification.create({
                    recipient: club.advisor,
                    title: "New Club Member",
                    message: `${user.name} has joined your club "${club.name}".`,
                    type: "general",
                    link: `/clubs/${club._id}`,
                });
            }
        } catch (notifErr) {
            console.error("Failed to generate notifications for club join:", notifErr.message);
        }

        res.status(200).json({
            success: true,
            message: `'${user.name}' added to '${club.name}'`,
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Remove a member from a club
// @route   DELETE /api/v1/clubs/:id/members/:userId
// @access  Faculty (own club), Admin
const removeMember = async (req, res, next) => {
    try {
        const { userId } = req.params;

        const club = await Club.findById(req.params.id);
        if (!club) {
            return res.status(404).json({
                success: false,
                message: "Club not found",
            });
        }

        // Authorization check
        if (
            club.advisor.toString() !== req.user._id.toString() &&
            req.user.role !== "admin" &&
            !(req.user.role === "student" && userId === req.user._id.toString())
        ) {
            return res.status(403).json({
                success: false,
                message: "Not authorized to manage this club's members",
            });
        }

        // Cannot remove the advisor
        if (club.advisor.toString() === userId) {
            return res.status(400).json({
                success: false,
                message: "Cannot remove the club advisor",
            });
        }

        // Remove member from club
        club.members = club.members.filter((m) => m.toString() !== userId);
        await club.save();

        // Remove club from user's memberships
        await User.findByIdAndUpdate(userId, {
            $pull: { clubMemberships: club._id },
        });

        res.status(200).json({
            success: true,
            message: "Member removed from club",
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get events by club
// @route   GET /api/v1/clubs/:id/events
// @access  Public
const getClubEvents = async (req, res, next) => {
    try {
        const { page = 1, limit = 20 } = req.query;
        const skip = (parseInt(page) - 1) * parseInt(limit);

        const club = await Club.findById(req.params.id);
        if (!club) {
            return res.status(404).json({
                success: false,
                message: "Club not found",
            });
        }

        // Restrict non-approved clubs' events to advisor and admin
        const user = req.user;
        const isAdmin = user && user.role === "admin";
        const advisorId = club.advisor && (club.advisor._id || club.advisor);
        const isAdvisor = user && advisorId && advisorId.toString() === user._id.toString();

        if (club.approvalStatus !== "approved") {
            if (!isAdmin && !isAdvisor) {
                return res.status(403).json({
                    success: false,
                    message: "Not authorized to access events for this club",
                });
            }
        }

        const filter = { club: req.params.id, status: "approved" };

        const [events, total] = await Promise.all([
            Event.find(filter)
                .populate("organizer", "name email avatar")
                .sort({ date: -1 })
                .skip(skip)
                .limit(parseInt(limit)),
            Event.countDocuments(filter),
        ]);

        res.status(200).json({
            success: true,
            count: events.length,
            total,
            totalPages: Math.ceil(total / parseInt(limit)),
            currentPage: parseInt(page),
            events,
        });
    } catch (error) {
        next(error);
    }
};

// @desc    AI: Suggest club details (name, description, category)
// @route   POST /api/v1/clubs/ai/suggest
// @access  Faculty, Admin
const aiSuggestClubDetails = async (req, res, next) => {
    try {
        const { concept } = req.body;

        if (!concept) {
            return res.status(400).json({
                success: false,
                message: "Concept prompt is required",
            });
        }

        const { suggestClubDetails } = require("../utils/aiService");
        const suggestions = await suggestClubDetails(concept);

        res.status(200).json({
            success: true,
            suggestions,
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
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
};
