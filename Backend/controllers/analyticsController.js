const Event = require("../models/Event");
const User = require("../models/User");
const Club = require("../models/Club");
const Registration = require("../models/Registration");
const Attendance = require("../models/Attendance");
const Feedback = require("../models/Feedback");

// @desc    Get platform-wide dashboard stats
// @route   GET /api/v1/analytics/dashboard
// @access  Admin
const getDashboardStats = async (req, res, next) => {
    try {
        const [
            totalUsers,
            totalEvents,
            totalClubs,
            totalRegistrations,
            totalAttendance,
        ] = await Promise.all([
            User.countDocuments(),
            Event.countDocuments(),
            Club.countDocuments({ isApproved: true }),
            Registration.countDocuments(),
            Attendance.countDocuments(),
        ]);

        // Users by role
        const usersByRole = await User.aggregate([
            { $group: { _id: "$role", count: { $sum: 1 } } },
            { $sort: { count: -1 } },
        ]);

        // Events by status
        const eventsByStatus = await Event.aggregate([
            { $group: { _id: "$status", count: { $sum: 1 } } },
            { $sort: { count: -1 } },
        ]);

        // Pending approvals
        const [pendingEvents, pendingClubs, pendingUsers] = await Promise.all([
            Event.countDocuments({ status: "pending" }),
            Club.countDocuments({ approvalStatus: "pending" }),
            User.countDocuments({ isApproved: false, role: { $ne: "student" } }),
        ]);

        // Recent activity — last 30 days
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

        const [recentRegistrations, recentEvents] = await Promise.all([
            Registration.countDocuments({
                registeredAt: { $gte: thirtyDaysAgo },
            }),
            Event.countDocuments({ createdAt: { $gte: thirtyDaysAgo } }),
        ]);

        // Per-event attendance breakdown (approved/completed events)
        const eventsForAttendance = await Event.find({
            status: { $in: ["approved", "completed"] },
        })
            .populate("organizer", "name")
            .select("title category organizer registrationCount")
            .sort({ date: -1 })
            .limit(50)
            .lean();

        // Batch-fetch registration and attendance counts per event
        const eventIds = eventsForAttendance.map((e) => e._id);
        const [regCounts, attCounts] = await Promise.all([
            Registration.aggregate([
                { $match: { event: { $in: eventIds }, status: { $ne: "cancelled" } } },
                { $group: { _id: "$event", count: { $sum: 1 } } },
            ]),
            Attendance.aggregate([
                { $match: { event: { $in: eventIds } } },
                { $group: { _id: "$event", count: { $sum: 1 } } },
            ]),
        ]);

        const regMap = regCounts.reduce((m, r) => { m[r._id.toString()] = r.count; return m; }, {});
        const attMap = attCounts.reduce((m, a) => { m[a._id.toString()] = a.count; return m; }, {});

        const eventAttendanceBreakdown = eventsForAttendance.map((e) => {
            const id = e._id.toString();
            const registered = regMap[id] || 0;
            const present = attMap[id] || 0;
            const percentage = registered > 0 ? parseFloat(((present / registered) * 100).toFixed(1)) : 0;
            return {
                eventId: e._id,
                title: e.title,
                category: e.category,
                organizer: e.organizer?.name || "Unknown",
                registered,
                present,
                attendancePercentage: percentage,
            };
        });

        res.status(200).json({
            success: true,
            dashboard: {
                overview: {
                    totalUsers,
                    totalEvents,
                    totalClubs,
                    totalRegistrations,
                    totalAttendance,
                },
                usersByRole: usersByRole.reduce((acc, item) => {
                    acc[item._id] = item.count;
                    return acc;
                }, {}),
                eventsByStatus: eventsByStatus.reduce((acc, item) => {
                    acc[item._id] = item.count;
                    return acc;
                }, {}),
                pendingApprovals: {
                    events: pendingEvents,
                    clubs: pendingClubs,
                    users: pendingUsers,
                },
                recentActivity: {
                    registrationsLast30Days: recentRegistrations,
                    eventsCreatedLast30Days: recentEvents,
                },
                eventAttendanceBreakdown,
            },
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get event engagement trends
// @route   GET /api/v1/analytics/events
// @access  Admin
const getEventAnalytics = async (req, res, next) => {
    try {
        // Events by category
        const eventsByCategory = await Event.aggregate([
            { $match: { status: "approved" } },
            { $group: { _id: "$category", count: { $sum: 1 } } },
            { $sort: { count: -1 } },
        ]);

        // Events by type
        const eventsByType = await Event.aggregate([
            { $match: { status: "approved" } },
            { $group: { _id: "$type", count: { $sum: 1 } } },
            { $sort: { count: -1 } },
        ]);

        // Top events by registrations
        const topEvents = await Event.find({ status: "approved" })
            .sort({ registrationCount: -1 })
            .limit(10)
            .select("title category date registrationCount capacity")
            .lean();

        // Monthly event creation trend (last 6 months)
        const sixMonthsAgo = new Date();
        sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

        const monthlyTrend = await Event.aggregate([
            { $match: { createdAt: { $gte: sixMonthsAgo } } },
            {
                $group: {
                    _id: {
                        year: { $year: "$createdAt" },
                        month: { $month: "$createdAt" },
                    },
                    count: { $sum: 1 },
                },
            },
            { $sort: { "_id.year": 1, "_id.month": 1 } },
        ]);

        // Average feedback ratings by category
        const ratingsByCategory = await Feedback.aggregate([
            {
                $lookup: {
                    from: "events",
                    localField: "event",
                    foreignField: "_id",
                    as: "eventData",
                },
            },
            { $unwind: "$eventData" },
            {
                $group: {
                    _id: "$eventData.category",
                    averageRating: { $avg: "$rating" },
                    feedbackCount: { $sum: 1 },
                },
            },
            { $sort: { averageRating: -1 } },
        ]);

        res.status(200).json({
            success: true,
            analytics: {
                eventsByCategory: eventsByCategory.reduce((acc, item) => {
                    acc[item._id] = item.count;
                    return acc;
                }, {}),
                eventsByType: eventsByType.reduce((acc, item) => {
                    acc[item._id] = item.count;
                    return acc;
                }, {}),
                topEvents,
                monthlyTrend: monthlyTrend.map((item) => ({
                    month: `${item._id.year}-${String(item._id.month).padStart(2, "0")}`,
                    count: item.count,
                })),
                ratingsByCategory: ratingsByCategory.map((item) => ({
                    category: item._id,
                    averageRating: parseFloat(item.averageRating.toFixed(2)),
                    feedbackCount: item.feedbackCount,
                })),
            },
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get club performance metrics
// @route   GET /api/v1/analytics/clubs
// @access  Admin
const getClubAnalytics = async (req, res, next) => {
    try {
        // Clubs by category
        const clubsByCategory = await Club.aggregate([
            { $match: { isApproved: true, isActive: true } },
            { $group: { _id: "$category", count: { $sum: 1 } } },
            { $sort: { count: -1 } },
        ]);

        // Top clubs by member count
        const topClubsByMembers = await Club.find({
            isApproved: true,
            isActive: true,
        })
            .sort({ "members.length": -1 })
            .limit(10)
            .select("name category members logo")
            .lean()
            .then((clubs) =>
                clubs.map((c) => ({
                    ...c,
                    memberCount: c.members?.length || 0,
                }))
            );

        // Top clubs by events hosted
        const topClubsByEvents = await Event.aggregate([
            { $match: { club: { $ne: null }, status: "approved" } },
            {
                $group: {
                    _id: "$club",
                    eventCount: { $sum: 1 },
                    totalRegistrations: { $sum: "$registrationCount" },
                },
            },
            { $sort: { eventCount: -1 } },
            { $limit: 10 },
            {
                $lookup: {
                    from: "clubs",
                    localField: "_id",
                    foreignField: "_id",
                    as: "clubData",
                },
            },
            { $unwind: "$clubData" },
            {
                $project: {
                    clubName: "$clubData.name",
                    category: "$clubData.category",
                    eventCount: 1,
                    totalRegistrations: 1,
                },
            },
        ]);

        res.status(200).json({
            success: true,
            analytics: {
                clubsByCategory: clubsByCategory.reduce((acc, item) => {
                    acc[item._id] = item.count;
                    return acc;
                }, {}),
                topClubsByMembers: topClubsByMembers.map((c) => ({
                    name: c.name,
                    category: c.category,
                    memberCount: c.memberCount,
                })),
                topClubsByEvents,
            },
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get platform AI-powered campus insights
// @route   GET /api/v1/analytics/ai-insights
// @access  Admin
const getAIInsights = async (req, res, next) => {
    try {
        const [
            totalUsers,
            totalEvents,
            totalClubs,
            totalRegistrations,
            totalAttendance,
        ] = await Promise.all([
            User.countDocuments(),
            Event.countDocuments(),
            Club.countDocuments({ isApproved: true }),
            Registration.countDocuments(),
            Attendance.countDocuments(),
        ]);

        // Events by category
        const eventsByCategory = await Event.aggregate([
            { $match: { status: "approved" } },
            { $group: { _id: "$category", count: { $sum: 1 } } },
            { $sort: { count: -1 } },
        ]);

        // Top events
        const topEvents = await Event.find({ status: "approved" })
            .sort({ registrationCount: -1 })
            .limit(5)
            .select("title category registrationCount capacity")
            .lean();

        // Clubs by category
        const clubsByCategory = await Club.aggregate([
            { $match: { isApproved: true, isActive: true } },
            { $group: { _id: "$category", count: { $sum: 1 } } },
            { $sort: { count: -1 } },
        ]);

        // Top clubs by member count
        const topClubsByMembers = await Club.find({
            isApproved: true,
            isActive: true,
        })
            .sort({ "members.length": -1 })
            .limit(5)
            .select("name category members")
            .lean()
            .then((clubs) =>
                clubs.map((c) => ({
                    name: c.name,
                    category: c.category,
                    memberCount: c.members?.length || 0,
                }))
            );

        // Compile metrics for Groq
        const metrics = {
            overview: {
                totalUsers,
                totalEvents,
                totalClubs,
                totalRegistrations,
                totalAttendance,
            },
            eventsByCategory: eventsByCategory.reduce((acc, item) => {
                acc[item._id] = item.count;
                return acc;
            }, {}),
            topEvents: topEvents.map(e => ({
                title: e.title,
                category: e.category,
                registrationCount: e.registrationCount,
                capacity: e.capacity,
            })),
            clubsByCategory: clubsByCategory.reduce((acc, item) => {
                acc[item._id] = item.count;
                return acc;
            }, {}),
            topClubsByMembers,
        };

        const { generateAdminInsights } = require("../utils/aiService");
        const insights = await generateAdminInsights(metrics);

        res.status(200).json({
            success: true,
            insights,
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getDashboardStats,
    getEventAnalytics,
    getClubAnalytics,
    getAIInsights,
};
