const Attendance = require("../models/Attendance");
const Registration = require("../models/Registration");
const Event = require("../models/Event");

// @desc    Verify QR code and mark attendance
// @route   POST /api/v1/attendance/verify
// @access  Faculty, Admin
const verifyAttendance = async (req, res, next) => {
    try {
        const { qrToken } = req.body;

        if (!qrToken) {
            return res.status(400).json({
                success: false,
                message: "qrToken is required",
            });
        }

        // Find registration by QR token
        const registration = await Registration.findOne({ qrToken })
            .populate("user", "name email department year avatar")
            .populate("event", "title date organizer");

        if (!registration) {
            return res.status(404).json({
                success: false,
                message: "Invalid QR code — registration not found",
            });
        }

        // Check event exists
        if (!registration.event) {
            return res.status(404).json({
                success: false,
                message: "Associated event not found",
            });
        }

        // Verify the scanner has authority over this event
        const event = await Event.findById(registration.event._id);
        if (
            req.user.role !== "admin" &&
            event.organizer.toString() !== req.user._id.toString()
        ) {
            return res.status(403).json({
                success: false,
                message: "Not authorized to scan attendance for this event",
            });
        }

        // Check if registration is active
        if (registration.status === "cancelled") {
            return res.status(400).json({
                success: false,
                message: "This registration has been cancelled",
            });
        }

        // Check if already attended
        if (registration.status === "attended") {
            return res.status(400).json({
                success: false,
                message: "Attendance already recorded for this registration",
                attendee: registration.user,
            });
        }

        // Mark registration as attended
        registration.status = "attended";
        await registration.save();

        // Create attendance record
        const attendance = await Attendance.create({
            registration: registration._id,
            event: registration.event._id,
            user: registration.user._id,
            checkedInBy: req.user._id,
        });

        // Send attendance marked notification to the student
        try {
            const Notification = require("../models/Notification");
            await Notification.create({
                recipient: registration.user._id,
                title: "Attendance Recorded",
                message: `Your attendance has been marked as Present for the event "${registration.event.title}".`,
                type: "general",
                link: `/student/dashboard`,
            });
        } catch (notifErr) {
            console.error("Failed to notify user on attendance scan:", notifErr.message);
        }

        res.status(200).json({
            success: true,
            message: `Attendance recorded for ${registration.user.name}`,
            attendance: {
                id: attendance._id,
                checkInTime: attendance.checkInTime,
                attendee: registration.user,
                event: registration.event.title,
            },
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get attendance list for an event
// @route   GET /api/v1/attendance/event/:eventId
// @access  Organizer, Admin
const getEventAttendance = async (req, res, next) => {
    try {
        const event = await Event.findById(req.params.eventId);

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
                message: "Not authorized to view attendance for this event",
            });
        }

        const attendanceList = await Attendance.find({
            event: req.params.eventId,
        })
            .populate("user", "name email department year avatar")
            .populate("checkedInBy", "name")
            .sort({ checkInTime: -1 });

        res.status(200).json({
            success: true,
            count: attendanceList.length,
            attendance: attendanceList,
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get current user's attendance history
// @route   GET /api/v1/attendance/my
// @access  Private
const getMyAttendance = async (req, res, next) => {
    try {
        const { page = 1, limit = 20 } = req.query;
        const skip = (parseInt(page) - 1) * parseInt(limit);

        const [attendance, total] = await Promise.all([
            Attendance.find({ user: req.user._id })
                .populate(
                    "event",
                    "title date startTime endTime venue mode category"
                )
                .sort({ checkInTime: -1 })
                .skip(skip)
                .limit(parseInt(limit)),
            Attendance.countDocuments({ user: req.user._id }),
        ]);

        res.status(200).json({
            success: true,
            count: attendance.length,
            total,
            totalPages: Math.ceil(total / parseInt(limit)),
            currentPage: parseInt(page),
            attendance,
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Mark attendance manually (present or absent)
// @route   POST /api/v1/attendance/mark
// @access  Faculty, Admin
const markAttendance = async (req, res, next) => {
    try {
        const { registrationId, status } = req.body;

        if (!registrationId || !status) {
            return res.status(400).json({
                success: false,
                message: "registrationId and status are required",
            });
        }

        const registration = await Registration.findById(registrationId)
            .populate("user", "name email department year avatar")
            .populate("event", "title date organizer");

        if (!registration) {
            return res.status(404).json({
                success: false,
                message: "Registration not found",
            });
        }

        const event = await Event.findById(registration.event._id);
        if (!event) {
            return res.status(404).json({
                success: false,
                message: "Associated event not found",
            });
        }

        // Verify the scanner/marker has authority over this event
        if (
            req.user.role !== "admin" &&
            event.organizer.toString() !== req.user._id.toString()
        ) {
            return res.status(403).json({
                success: false,
                message: "Not authorized to manage attendance for this event",
            });
        }

        if (registration.status === "cancelled") {
            return res.status(400).json({
                success: false,
                message: "Cannot mark attendance for a cancelled registration",
            });
        }

        if (status === "attended") {
            // Mark as present
            registration.status = "attended";
            await registration.save();

            // Create attendance record if it does not exist
            let attendance = await Attendance.findOne({ registration: registrationId });
            if (!attendance) {
                attendance = await Attendance.create({
                    registration: registrationId,
                    event: registration.event._id,
                    user: registration.user._id,
                    checkedInBy: req.user._id,
                });
            }

            // Send attendance marked notification to the student
            try {
                const Notification = require("../models/Notification");
                await Notification.create({
                    recipient: registration.user._id,
                    title: "Attendance Recorded",
                    message: `Your attendance has been marked as Present for the event "${registration.event.title}".`,
                    type: "general",
                    link: `/student/dashboard`,
                });
            } catch (notifErr) {
                console.error("Failed to notify user on manual attendance:", notifErr.message);
            }

            return res.status(200).json({
                success: true,
                message: `Marked ${registration.user.name} as Present`,
                registration,
            });
        } else if (status === "absent") {
            // Mark as absent (revert status back to registered)
            registration.status = "registered";
            await registration.save();

            // Remove attendance record
            await Attendance.findOneAndDelete({ registration: registrationId });

            return res.status(200).json({
                success: true,
                message: `Marked ${registration.user.name} as Absent`,
                registration,
            });
        } else {
            return res.status(400).json({
                success: false,
                message: "Invalid status. Must be 'attended' or 'absent'",
            });
        }
    } catch (error) {
        next(error);
    }
};

module.exports = {
    verifyAttendance,
    getEventAttendance,
    getMyAttendance,
    markAttendance,
};
