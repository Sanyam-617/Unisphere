const mongoose = require("mongoose");

const attendanceSchema = new mongoose.Schema(
    {
        registration: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Registration",
            required: true,
        },
        event: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Event",
            required: true,
        },
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        checkInTime: {
            type: Date,
            default: Date.now,
        },
        checkedInBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User", // faculty / admin who scanned
        },
    },
    {
        timestamps: true,
    }
);

// Indexes
attendanceSchema.index({ event: 1 });
attendanceSchema.index({ user: 1 });
attendanceSchema.index({ registration: 1 }, { unique: true }); // one check-in per registration

module.exports = mongoose.model("Attendance", attendanceSchema);
