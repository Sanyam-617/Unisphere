const mongoose = require("mongoose");

const eventSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: [true, "Event title is required"],
            trim: true,
            maxlength: [200, "Title cannot exceed 200 characters"],
        },
        description: {
            type: String,
            required: [true, "Event description is required"],
            maxlength: [5000, "Description cannot exceed 5000 characters"],
        },
        type: {
            type: String,
            enum: ["event", "workshop", "seminar", "webinar", "meetup"],
            default: "event",
        },
        category: {
            type: String,
            enum: [
                "technical",
                "cultural",
                "sports",
                "social",
                "academic",
                "other",
            ],
            default: "other",
        },
        tags: {
            type: [String],
            default: [],
        },
        club: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Club",
            default: null, // null = independent / admin event
        },
        organizer: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: [true, "Event must have an organizer"],
        },
        date: {
            type: Date,
            required: [true, "Event date is required"],
        },
        startTime: {
            type: String, // "14:00"
        },
        endTime: {
            type: String, // "16:00"
        },
        venue: {
            type: String,
            trim: true,
        },
        mode: {
            type: String,
            enum: ["offline", "online", "hybrid"],
            default: "offline",
        },
        meetingLink: {
            type: String,
            default: "",
        },
        banner: {
            type: String,
            default: "",
        },
        capacity: {
            type: Number,
            default: 0, // 0 = unlimited
            min: 0,
        },
        registrationDeadline: {
            type: Date,
        },
        status: {
            type: String,
            enum: [
                "draft",
                "pending",
                "approved",
                "rejected",
                "cancelled",
                "completed",
            ],
            default: "pending",
        },
        rejectionReason: {
            type: String,
            default: "",
        },
        approvedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
        },
        registrationCount: {
            type: Number,
            default: 0,
        },
    },
    {
        timestamps: true,
    }
);

// Indexes for common queries
eventSchema.index({ status: 1, date: -1 });
eventSchema.index({ club: 1 });
eventSchema.index({ organizer: 1 });
eventSchema.index({ tags: 1 });
eventSchema.index({ category: 1 });

// Helper static to compute lifecycle status
eventSchema.statics.getLifecycleStatus = function(event) {
    if (event.status === "cancelled") return "cancelled";
    if (event.status === "completed") return "completed";

    const now = new Date();
    const eventDate = new Date(event.date);

    const startStr = event.startTime || "00:00";
    const endStr = event.endTime || "23:59";

    const [startH, startM] = startStr.split(":").map(Number);
    const [endH, endM] = endStr.split(":").map(Number);

    const startDate = new Date(eventDate.getFullYear(), eventDate.getMonth(), eventDate.getDate(), startH, startM);
    const endDate = new Date(eventDate.getFullYear(), eventDate.getMonth(), eventDate.getDate(), endH, endM);

    if (now < startDate) {
        return "upcoming";
    } else if (now >= startDate && now <= endDate) {
        return "ongoing";
    } else {
        return "completed";
    }
};

// Virtual property for lifecycle status
eventSchema.virtual("lifecycleStatus").get(function() {
    return this.constructor.getLifecycleStatus(this);
});

// Ensure virtuals are serialized
eventSchema.set("toObject", { virtuals: true });
eventSchema.set("toJSON", { virtuals: true });

module.exports = mongoose.model("Event", eventSchema);
