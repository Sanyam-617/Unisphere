const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
    {
        recipient: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        title: {
            type: String,
            required: [true, "Notification title is required"],
            trim: true,
        },
        message: {
            type: String,
            required: [true, "Notification message is required"],
        },
        type: {
            type: String,
            enum: [
                "event_approved",
                "event_rejected",
                "registration",
                "reminder",
                "general",
            ],
            default: "general",
        },
        isRead: {
            type: Boolean,
            default: false,
        },
        link: {
            type: String, // deep link to relevant page
            default: "",
        },
    },
    {
        timestamps: true,
    }
);

// Index for fetching user's notifications sorted by date
notificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });

module.exports = mongoose.model("Notification", notificationSchema);
