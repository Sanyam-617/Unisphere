const Event = require("../models/Event");
const Club = require("../models/Club");
const Registration = require("../models/Registration");
const Notification = require("../models/Notification");
const Attendance = require("../models/Attendance");
const {
    getRecommendations,
    enhanceEventDescription,
    generateEventTags,
    suggestEventDetails,
} = require("../utils/aiService");

// @desc    Create a new event
// @route   POST /api/v1/events
// @access  Faculty, Admin
const createEvent = async (req, res, next) => {
    try {
        const {
            title,
            description,
            type,
            category,
            tags,
            club,
            date,
            startTime,
            endTime,
            venue,
            mode,
            meetingLink,
            banner,
            capacity,
            registrationDeadline,
        } = req.body;

        if (!title || !description || !date) {
            return res.status(400).json({
                success: false,
                message: "Title, description, and date are required",
            });
        }

        // If event is for a club, verify the user is that club's advisor
        if (club) {
            const clubDoc = await Club.findById(club);
            if (!clubDoc) {
                return res.status(404).json({
                    success: false,
                    message: "Club not found",
                });
            }

            if (
                req.user.role !== "admin" &&
                clubDoc.advisor.toString() !== req.user._id.toString()
            ) {
                return res.status(403).json({
                    success: false,
                    message:
                        "Only the club advisor or admin can create events for this club",
                });
            }
        }

        // Determine initial status
        const status = req.user.role === "admin" ? "approved" : "pending";

        const event = await Event.create({
            title,
            description,
            type: type || "event",
            category: category || "other",
            tags: tags || [],
            club: club || null,
            organizer: req.user._id,
            date,
            startTime,
            endTime,
            venue,
            mode: mode || "offline",
            meetingLink,
            banner,
            capacity: capacity || 0,
            registrationDeadline,
            status,
            approvedBy: req.user.role === "admin" ? req.user._id : undefined,
        });

        res.status(201).json({
            success: true,
            message:
                status === "approved"
                    ? "Event created and approved"
                    : "Event created — pending admin approval",
            event,
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get all events (with filters, search, pagination)
// @route   GET /api/v1/events
// @access  Public
const getEvents = async (req, res, next) => {
    try {
        const {
            status,
            category,
            type,
            mode,
            club,
            search,
            startDate,
            endDate,
            page = 1,
            limit = 20,
            sort = "-date",
            lifecycle,
            organizer,
        } = req.query;

        const filter = {};

        // Filter by organizer if specified
        if (organizer) {
            filter.organizer = organizer;
        }

        // Apply visibility rules based on authorization status and roles
        const user = req.user;
        const isAdmin = user && user.role === "admin";
        const isFaculty = user && user.role === "faculty";

        const andClauses = [];

        if (!isAdmin) {
            if (isFaculty) {
                // Faculty can see their own events of any status, or others' approved/completed events
                andClauses.push({
                    $or: [
                        { organizer: user._id },
                        { status: { $in: ["approved", "completed"] } }
                    ]
                });
            } else {
                // Students and Guests can only see approved or completed events
                andClauses.push({
                    status: { $in: ["approved", "completed"] }
                });
            }
        }

        if (andClauses.length > 0) {
            filter.$and = andClauses;
        }

        if (status) filter.status = status;

        // Apply lifecycle filtering
        const selectedLifecycle = lifecycle || (status === "approved" ? "upcoming_ongoing" : "all");

        if (selectedLifecycle !== "all") {
            const now = new Date();
            const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            const timeStr = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
            const endOfToday = new Date(startOfToday.getTime() + 24 * 60 * 60 * 1000 - 1);

            if (selectedLifecycle === "upcoming") {
                filter.$or = [
                    { date: { $gt: endOfToday } },
                    {
                        date: { $gte: startOfToday, $lte: endOfToday },
                        startTime: { $gt: timeStr }
                    }
                ];
            } else if (selectedLifecycle === "ongoing") {
                filter.date = { $gte: startOfToday, $lte: endOfToday };
                filter.startTime = { $lte: timeStr };
                filter.endTime = { $gte: timeStr };
            } else if (selectedLifecycle === "completed") {
                filter.$or = [
                    { date: { $lt: startOfToday } },
                    {
                        date: { $gte: startOfToday, $lte: endOfToday },
                        endTime: { $lt: timeStr }
                    }
                ];
            } else if (selectedLifecycle === "cancelled") {
                filter.status = "cancelled";
            } else if (selectedLifecycle === "upcoming_ongoing") {
                filter.$or = [
                    { date: { $gt: endOfToday } },
                    {
                        date: { $gte: startOfToday, $lte: endOfToday },
                        endTime: { $gte: timeStr }
                    }
                ];
            }
        }
        if (category) filter.category = category;
        if (type) filter.type = type;
        if (mode) filter.mode = mode;
        if (club) filter.club = club;

        if (search) {
            filter.$or = [
                { title: new RegExp(search, "i") },
                { description: new RegExp(search, "i") },
                { tags: { $in: [new RegExp(search, "i")] } },
            ];
        }

        if (startDate || endDate) {
            filter.date = {};
            if (startDate) filter.date.$gte = new Date(startDate);
            if (endDate) filter.date.$lte = new Date(endDate);
        }

        const skip = (parseInt(page) - 1) * parseInt(limit);

        const [events, total] = await Promise.all([
            Event.find(filter)
                .populate("organizer", "name email avatar")
                .populate("club", "name logo")
                .sort(sort)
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

// @desc    Get upcoming approved events
// @route   GET /api/v1/events/upcoming
// @access  Public
const getUpcomingEvents = async (req, res, next) => {
    try {
        const { limit = 10 } = req.query;

        const events = await Event.find({
            status: "approved",
            date: { $gte: new Date() },
        })
            .populate("organizer", "name email avatar")
            .populate("club", "name logo")
            .sort({ date: 1 })
            .limit(parseInt(limit));

        res.status(200).json({
            success: true,
            count: events.length,
            events,
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get AI-powered event recommendations
// @route   GET /api/v1/events/recommendations
// @access  Private
const getEventRecommendations = async (req, res, next) => {
    try {
        // 1. Get user's past registrations to build interest profile
        const pastRegistrations = await Registration.find({
            user: req.user._id,
        }).populate("event", "category tags type");

        const pastCategories = [
            ...new Set(
                pastRegistrations
                    .filter((r) => r.event)
                    .map((r) => r.event.category)
            ),
        ];

        const pastTags = [
            ...new Set(
                pastRegistrations
                    .filter((r) => r.event)
                    .flatMap((r) => r.event.tags)
            ),
        ];

        // 2. Build user profile for AI
        const userProfile = {
            name: req.user.name,
            department: req.user.department,
            year: req.user.year,
            interests: req.user.interests,
            pastCategories,
            pastTags,
        };

        // 3. Get upcoming approved events the user hasn't registered for
        const registeredEventIds = pastRegistrations.map((r) => r.event?._id);

        const upcomingEvents = await Event.find({
            status: "approved",
            date: { $gte: new Date() },
            _id: { $nin: registeredEventIds },
        })
            .populate("club", "name")
            .lean();

        // Add clubName for AI context
        const eventsForAI = upcomingEvents.map((e) => ({
            ...e,
            clubName: e.club?.name || null,
        }));

        // 4. Get AI recommendations
        const recommendations = await getRecommendations(
            userProfile,
            eventsForAI
        );

        // 5. Map recommendations back to full event objects
        const recommendedEvents = recommendations
            .sort((a, b) => b.relevanceScore - a.relevanceScore)
            .map((rec) => {
                const event = upcomingEvents.find(
                    (e) => e._id.toString() === rec.eventId
                );
                return event
                    ? { ...event, relevanceScore: rec.relevanceScore, reason: rec.reason }
                    : null;
            })
            .filter(Boolean);

        res.status(200).json({
            success: true,
            count: recommendedEvents.length,
            recommendations: recommendedEvents,
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get single event details
// @route   GET /api/v1/events/:id
// @access  Public
const getEvent = async (req, res, next) => {
    try {
        const event = await Event.findById(req.params.id)
            .populate("organizer", "name email avatar department")
            .populate("club", "name logo category")
            .populate("approvedBy", "name");

        if (!event) {
            return res.status(404).json({
                success: false,
                message: "Event not found",
            });
        }

        // Restrict non-approved/non-completed events (draft, pending, rejected) to owner and admin
        const user = req.user;
        const isAdmin = user && user.role === "admin";
        const organizerId = event.organizer && (event.organizer._id || event.organizer);
        const isOwner = user && organizerId && organizerId.toString() === user._id.toString();

        if (["draft", "pending", "rejected"].includes(event.status)) {
            if (!isAdmin && !isOwner) {
                return res.status(403).json({
                    success: false,
                    message: "Not authorized to access this event",
                });
            }
        }

        const attendedCount = await Attendance.countDocuments({ event: event._id });

        res.status(200).json({
            success: true,
            event: {
                ...event.toObject(),
                attendedCount,
            },
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Update an event
// @route   PUT /api/v1/events/:id
// @access  Organizer, Admin
const updateEvent = async (req, res, next) => {
    try {
        let event = await Event.findById(req.params.id);

        if (!event) {
            return res.status(404).json({
                success: false,
                message: "Event not found",
            });
        }

        // Only organizer or admin can update
        if (
            event.organizer.toString() !== req.user._id.toString() &&
            req.user.role !== "admin"
        ) {
            return res.status(403).json({
                success: false,
                message: "Not authorized to update this event",
            });
        }

        const allowedFields = [
            "title",
            "description",
            "type",
            "category",
            "tags",
            "date",
            "startTime",
            "endTime",
            "venue",
            "mode",
            "meetingLink",
            "banner",
            "capacity",
            "registrationDeadline",
        ];

        const updates = {};
        allowedFields.forEach((field) => {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        });

        event = await Event.findByIdAndUpdate(req.params.id, updates, {
            new: true,
            runValidators: true,
        });

        res.status(200).json({
            success: true,
            message: "Event updated successfully",
            event,
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Cancel an event
// @route   DELETE /api/v1/events/:id
// @access  Organizer, Admin
const cancelEvent = async (req, res, next) => {
    try {
        const event = await Event.findById(req.params.id);

        if (!event) {
            return res.status(404).json({
                success: false,
                message: "Event not found",
            });
        }

        // Only organizer or admin can cancel
        if (
            event.organizer.toString() !== req.user._id.toString() &&
            req.user.role !== "admin"
        ) {
            return res.status(403).json({
                success: false,
                message: "Not authorized to cancel this event",
            });
        }

        event.status = "cancelled";
        await event.save();

        // Notify registered users
        const registrations = await Registration.find({
            event: event._id,
            status: "registered",
        });

        const notifications = registrations.map((reg) => ({
            recipient: reg.user,
            title: "Event Cancelled",
            message: `The event "${event.title}" has been cancelled.`,
            type: "general",
            link: `/events/${event._id}`,
        }));

        if (notifications.length > 0) {
            await Notification.insertMany(notifications);
        }

        res.status(200).json({
            success: true,
            message: "Event has been cancelled",
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Approve an event
// @route   PUT /api/v1/events/:id/approve
// @access  Admin
const approveEvent = async (req, res, next) => {
    try {
        const event = await Event.findById(req.params.id);

        if (!event) {
            return res.status(404).json({
                success: false,
                message: "Event not found",
            });
        }

        if (event.status !== "pending") {
            return res.status(400).json({
                success: false,
                message: `Cannot approve event with status '${event.status}'`,
            });
        }

        event.status = "approved";
        event.approvedBy = req.user._id;
        await event.save();

        // Notify the organizer
        await Notification.create({
            recipient: event.organizer,
            title: "Event Approved",
            message: `Your event "${event.title}" has been approved!`,
            type: "event_approved",
            link: `/events/${event._id}`,
        });

        res.status(200).json({
            success: true,
            message: "Event approved",
            event,
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Reject an event
// @route   PUT /api/v1/events/:id/reject
// @access  Admin
const rejectEvent = async (req, res, next) => {
    try {
        const { reason } = req.body;

        const event = await Event.findById(req.params.id);

        if (!event) {
            return res.status(404).json({
                success: false,
                message: "Event not found",
            });
        }

        if (event.status !== "pending") {
            return res.status(400).json({
                success: false,
                message: `Cannot reject event with status '${event.status}'`,
            });
        }

        event.status = "rejected";
        event.rejectionReason = reason || "";
        await event.save();

        // Notify the organizer
        await Notification.create({
            recipient: event.organizer,
            title: "Event Rejected",
            message: `Your event "${event.title}" has been rejected.${reason ? ` Reason: ${reason}` : ""}`,
            type: "event_rejected",
            link: `/events/${event._id}`,
        });

        res.status(200).json({
            success: true,
            message: "Event rejected",
            event,
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get registrations for an event
// @route   GET /api/v1/events/:id/registrations
// @access  Organizer, Admin
const getEventRegistrations = async (req, res, next) => {
    try {
        const event = await Event.findById(req.params.id);

        if (!event) {
            return res.status(404).json({
                success: false,
                message: "Event not found",
            });
        }

        // Only organizer or admin
        if (
            event.organizer.toString() !== req.user._id.toString() &&
            req.user.role !== "admin"
        ) {
            return res.status(403).json({
                success: false,
                message: "Not authorized to view registrations for this event",
            });
        }

        const registrations = await Registration.find({
            event: req.params.id,
        })
            .populate("user", "name email department year avatar")
            .sort({ registeredAt: -1 });

        res.status(200).json({
            success: true,
            count: registrations.length,
            registrations,
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get event analytics
// @route   GET /api/v1/events/:id/analytics
// @access  Organizer, Admin
const getEventAnalytics = async (req, res, next) => {
    try {
        const event = await Event.findById(req.params.id);

        if (!event) {
            return res.status(404).json({
                success: false,
                message: "Event not found",
            });
        }

        // Only organizer or admin
        if (
            event.organizer.toString() !== req.user._id.toString() &&
            req.user.role !== "admin"
        ) {
            return res.status(403).json({
                success: false,
                message: "Not authorized to view analytics for this event",
            });
        }

        const Attendance = require("../models/Attendance");
        const Feedback = require("../models/Feedback");

        const [totalRegistrations, attendedCount, feedbacks] =
            await Promise.all([
                Registration.countDocuments({ event: req.params.id }),
                Attendance.countDocuments({ event: req.params.id }),
                Feedback.find({ event: req.params.id }),
            ]);

        const cancelledCount = await Registration.countDocuments({
            event: req.params.id,
            status: "cancelled",
        });

        const avgRating =
            feedbacks.length > 0
                ? (
                      feedbacks.reduce((sum, f) => sum + f.rating, 0) /
                      feedbacks.length
                  ).toFixed(2)
                : null;

        const attendanceRate =
            totalRegistrations > 0
                ? (
                      (attendedCount / (totalRegistrations - cancelledCount)) *
                      100
                  ).toFixed(1)
                : 0;

        res.status(200).json({
            success: true,
            analytics: {
                eventTitle: event.title,
                totalRegistrations,
                cancelledRegistrations: cancelledCount,
                activeRegistrations: totalRegistrations - cancelledCount,
                attendedCount,
                attendanceRate: `${attendanceRate}%`,
                capacity: event.capacity || "Unlimited",
                fillRate:
                    event.capacity > 0
                        ? `${((totalRegistrations / event.capacity) * 100).toFixed(1)}%`
                        : "N/A",
                feedbackCount: feedbacks.length,
                averageRating: avgRating ? parseFloat(avgRating) : null,
            },
        });
    } catch (error) {
        next(error);
    }
};

// @desc    AI: Enhance event description
// @route   POST /api/v1/events/ai/enhance-description
// @access  Faculty, Admin
const aiEnhanceDescription = async (req, res, next) => {
    try {
        const { title, description, category, type } = req.body;

        if (!title || !description) {
            return res.status(400).json({
                success: false,
                message: "Title and description are required",
            });
        }

        const enhanced = await enhanceEventDescription(
            title,
            description,
            category || "other",
            type || "event"
        );

        res.status(200).json({
            success: true,
            original: description,
            enhanced,
        });
    } catch (error) {
        next(error);
    }
};

// @desc    AI: Generate tags for an event
// @route   POST /api/v1/events/ai/generate-tags
// @access  Faculty, Admin
const aiGenerateTags = async (req, res, next) => {
    try {
        const { title, description, category, type } = req.body;

        if (!title || !description) {
            return res.status(400).json({
                success: false,
                message: "Title and description are required",
            });
        }

        const tags = await generateEventTags(
            title,
            description,
            category || "other",
            type || "event"
        );

        res.status(200).json({
            success: true,
            tags,
        });
    } catch (error) {
        next(error);
    }
};

// @desc    AI: Suggest event details (title, description, category)
// @route   POST /api/v1/events/ai/suggest
// @access  Faculty, Admin
const aiSuggestEventDetails = async (req, res, next) => {
    try {
        const { concept } = req.body;

        if (!concept) {
            return res.status(400).json({
                success: false,
                message: "Concept prompt is required",
            });
        }

        const suggestions = await suggestEventDetails(concept);

        res.status(200).json({
            success: true,
            suggestions,
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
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
};
