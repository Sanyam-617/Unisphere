const Feedback = require("../models/Feedback");
const Registration = require("../models/Registration");
const Event = require("../models/Event");

// @desc    Submit feedback for an attended event
// @route   POST /api/v1/feedback
// @access  Private
const submitFeedback = async (req, res, next) => {
    try {
        const { eventId, rating, comment } = req.body;

        if (!eventId || !rating) {
            return res.status(400).json({
                success: false,
                message: "eventId and rating are required",
            });
        }

        if (rating < 1 || rating > 5) {
            return res.status(400).json({
                success: false,
                message: "Rating must be between 1 and 5",
            });
        }

        // Verify the event exists
        const event = await Event.findById(eventId);
        if (!event) {
            return res.status(404).json({
                success: false,
                message: "Event not found",
            });
        }

        // Verify the user attended the event
        const registration = await Registration.findOne({
            user: req.user._id,
            event: eventId,
            status: "attended",
        });

        if (!registration) {
            return res.status(400).json({
                success: false,
                message:
                    "You can only submit feedback for events you have attended",
            });
        }

        // Check if feedback already submitted
        const existingFeedback = await Feedback.findOne({
            user: req.user._id,
            event: eventId,
        });

        if (existingFeedback) {
            return res.status(400).json({
                success: false,
                message: "You have already submitted feedback for this event",
            });
        }

        const feedback = await Feedback.create({
            user: req.user._id,
            event: eventId,
            rating,
            comment: comment || "",
        });

        res.status(201).json({
            success: true,
            message: "Feedback submitted successfully",
            feedback,
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get feedbacks for an event
// @route   GET /api/v1/feedback/event/:eventId
// @access  Public
const getEventFeedback = async (req, res, next) => {
    try {
        const { page = 1, limit = 20 } = req.query;
        const skip = (parseInt(page) - 1) * parseInt(limit);

        const event = await Event.findById(req.params.eventId);
        if (!event) {
            return res.status(404).json({
                success: false,
                message: "Event not found",
            });
        }

        const [feedbacks, total] = await Promise.all([
            Feedback.find({ event: req.params.eventId })
                .populate("user", "name avatar department")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(parseInt(limit)),
            Feedback.countDocuments({ event: req.params.eventId }),
        ]);

        // Calculate aggregate stats
        const allFeedbacks = await Feedback.find({
            event: req.params.eventId,
        });
        const avgRating =
            allFeedbacks.length > 0
                ? (
                      allFeedbacks.reduce((sum, f) => sum + f.rating, 0) /
                      allFeedbacks.length
                  ).toFixed(2)
                : null;

        // Rating distribution
        const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
        allFeedbacks.forEach((f) => {
            distribution[f.rating]++;
        });

        res.status(200).json({
            success: true,
            count: feedbacks.length,
            total,
            totalPages: Math.ceil(total / parseInt(limit)),
            currentPage: parseInt(page),
            averageRating: avgRating ? parseFloat(avgRating) : null,
            ratingDistribution: distribution,
            feedbacks,
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    submitFeedback,
    getEventFeedback,
};
