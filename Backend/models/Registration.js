const mongoose = require("mongoose");

const registrationSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: [true, "User is required"],
        },
        event: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Event",
            required: [true, "Event is required"],
        },
        qrCode: {
            type: String, // base64 encoded QR image
        },
        qrToken: {
            type: String, // unique token encoded in the QR
            unique: true,
        },
        status: {
            type: String,
            enum: ["registered", "attended", "cancelled"],
            default: "registered",
        },
        registeredAt: {
            type: Date,
            default: Date.now,
        },
    },
    {
        timestamps: true,
    }
);

// One registration per user per event
registrationSchema.index({ user: 1, event: 1 }, { unique: true });

module.exports = mongoose.model("Registration", registrationSchema);
