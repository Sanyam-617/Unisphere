const Registration = require("../models/Registration");
const Event = require("../models/Event");
const Notification = require("../models/Notification");
const generateQR = require("../utils/generateQR");

// @desc    Register for an event
// @route   POST /api/v1/registrations
// @access  Private
const registerForEvent = async (req, res, next) => {
    try {
        const { eventId } = req.body;

        if (!eventId) {
            return res.status(400).json({
                success: false,
                message: "eventId is required",
            });
        }

        // Check event exists and is approved
        const event = await Event.findById(eventId);
        if (!event) {
            return res.status(404).json({
                success: false,
                message: "Event not found",
            });
        }

        if (event.status !== "approved") {
            return res.status(400).json({
                success: false,
                message: "Cannot register for an event that is not approved",
            });
        }

        if (event.lifecycleStatus === "completed" || event.lifecycleStatus === "cancelled") {
            return res.status(400).json({
                success: false,
                message: `Cannot register for an event that is ${event.lifecycleStatus}`,
            });
        }

        // Check registration deadline
        if (
            event.registrationDeadline &&
            new Date() > new Date(event.registrationDeadline)
        ) {
            return res.status(400).json({
                success: false,
                message: "Registration deadline has passed",
            });
        }

        // Check capacity
        if (event.capacity > 0 && event.registrationCount >= event.capacity) {
            return res.status(400).json({
                success: false,
                message: "Event is at full capacity",
            });
        }

        // Check for duplicate registration
        const existing = await Registration.findOne({
            user: req.user._id,
            event: eventId,
        });
        if (existing) {
            if (existing.status === "cancelled") {
                // Re-register: reactivate the cancelled registration
                const { qrToken, qrCode } = await generateQR();
                existing.status = "registered";
                existing.qrToken = qrToken;
                existing.qrCode = qrCode;
                existing.registeredAt = new Date();
                await existing.save();

                // Increment count
                event.registrationCount += 1;
                await event.save();

                return res.status(200).json({
                    success: true,
                    message: "Re-registered for event successfully",
                    registration: existing,
                });
            }

            return res.status(400).json({
                success: false,
                message: "Already registered for this event",
            });
        }

        // Generate QR code
        const { qrToken, qrCode } = await generateQR();

        // Create registration
        const registration = await Registration.create({
            user: req.user._id,
            event: eventId,
            qrToken,
            qrCode,
        });

        // Increment registration count on event
        event.registrationCount += 1;
        await event.save();

        // Send notification
        await Notification.create({
            recipient: req.user._id,
            title: "Registration Confirmed",
            message: `You have successfully registered for "${event.title}"`,
            type: "registration",
            link: `/registrations/${registration._id}`,
        });

        res.status(201).json({
            success: true,
            message: "Registered for event successfully",
            registration,
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get current user's registrations
// @route   GET /api/v1/registrations/my
// @access  Private
const getMyRegistrations = async (req, res, next) => {
    try {
        const { status, page = 1, limit = 20 } = req.query;
        const skip = (parseInt(page) - 1) * parseInt(limit);

        const filter = { user: req.user._id };
        if (status) filter.status = status;

        const [registrations, total] = await Promise.all([
            Registration.find(filter)
                .populate({
                    path: "event",
                    select: "title date startTime endTime venue mode status banner club",
                    populate: { path: "club", select: "name logo" },
                })
                .sort({ registeredAt: -1 })
                .skip(skip)
                .limit(parseInt(limit)),
            Registration.countDocuments(filter),
        ]);

        res.status(200).json({
            success: true,
            count: registrations.length,
            total,
            totalPages: Math.ceil(total / parseInt(limit)),
            currentPage: parseInt(page),
            registrations,
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get single registration with QR code
// @route   GET /api/v1/registrations/:id
// @access  Private (own registration), Admin
const getRegistration = async (req, res, next) => {
    try {
        const registration = await Registration.findById(req.params.id)
            .populate(
                "event",
                "title date startTime endTime venue mode status banner"
            )
            .populate("user", "name email department year");

        if (!registration) {
            return res.status(404).json({
                success: false,
                message: "Registration not found",
            });
        }

        // Only the registrant or admin can view
        if (
            registration.user._id.toString() !== req.user._id.toString() &&
            req.user.role !== "admin"
        ) {
            return res.status(403).json({
                success: false,
                message: "Not authorized to view this registration",
            });
        }

        res.status(200).json({
            success: true,
            registration,
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Cancel a registration
// @route   DELETE /api/v1/registrations/:id
// @access  Private (own), Admin
const cancelRegistration = async (req, res, next) => {
    try {
        const registration = await Registration.findById(
            req.params.id
        ).populate("event", "title");

        if (!registration) {
            return res.status(404).json({
                success: false,
                message: "Registration not found",
            });
        }

        // Only the registrant or admin can cancel
        if (
            registration.user.toString() !== req.user._id.toString() &&
            req.user.role !== "admin"
        ) {
            return res.status(403).json({
                success: false,
                message: "Not authorized to cancel this registration",
            });
        }

        if (registration.status === "cancelled") {
            return res.status(400).json({
                success: false,
                message: "Registration is already cancelled",
            });
        }

        if (registration.status === "attended") {
            return res.status(400).json({
                success: false,
                message: "Cannot cancel — attendance already recorded",
            });
        }

        registration.status = "cancelled";
        await registration.save();

        // Decrement registration count
        await Event.findByIdAndUpdate(registration.event._id, {
            $inc: { registrationCount: -1 },
        });

        res.status(200).json({
            success: true,
            message: "Registration cancelled successfully",
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    registerForEvent,
    getMyRegistrations,
    getRegistration,
    cancelRegistration,
};
