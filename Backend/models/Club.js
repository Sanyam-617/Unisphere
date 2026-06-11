const mongoose = require("mongoose");

const clubSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, "Club name is required"],
            unique: true,
            trim: true,
            maxlength: [150, "Club name cannot exceed 150 characters"],
        },
        description: {
            type: String,
            trim: true,
            maxlength: [2000, "Description cannot exceed 2000 characters"],
        },
        logo: {
            type: String,
            default: "",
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
        advisor: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: [true, "Club must have an advisor"],
        },
        members: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "User",
            },
        ],
        isActive: {
            type: Boolean,
            default: true,
        },
        isApproved: {
            type: Boolean,
            default: false,
        },
        approvalStatus: {
            type: String,
            enum: ["pending", "approved", "rejected"],
            default: "pending",
        },

        socialLinks: {
            website: { type: String, default: "" },
            instagram: { type: String, default: "" },
            linkedin: { type: String, default: "" },
        },
    },
    {
        timestamps: true,
    }
);

// Indexes
clubSchema.index({ advisor: 1 });
clubSchema.index({ category: 1 });

module.exports = mongoose.model("Club", clubSchema);
