const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, "Name is required"],
            trim: true,
            maxlength: [100, "Name cannot exceed 100 characters"],
        },
        email: {
            type: String,
            required: [true, "Email is required"],
            unique: true,
            lowercase: true,
            trim: true,
            match: [
                /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
                "Please provide a valid email",
            ],
        },
        password: {
            type: String,
            required: [true, "Password is required"],
            minlength: [6, "Password must be at least 6 characters"],
            select: false, // don't return password in queries by default
        },
        role: {
            type: String,
            enum: ["student", "faculty", "admin"],
            default: "student",
        },
        department: {
            type: String,
            trim: true,
        },
        year: {
            type: Number,
            min: 1,
            max: 6,
        },
        avatar: {
            type: String,
            default: "",
        },
        interests: {
            type: [String],
            default: [],
        },
        clubMemberships: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "Club",
            },
        ],
        isApproved: {
            type: Boolean,
            default: false,
        },
    },
    {
        timestamps: true,
    }
);

// Indexes

// Hash password before saving + auto-approve students
userSchema.pre("save", async function () {
    // Auto-approve students (they don't need admin approval)
    if (this.isNew && this.role === "student") {
        this.isApproved = true;
    }

    // Only hash password if it was modified
    if (!this.isModified("password")) return;

    const saltRounds = parseInt(process.env.BCRYPT_SALT_ROUNDS) || 12;
    const salt = await bcrypt.genSalt(saltRounds);
    this.password = await bcrypt.hash(this.password, salt);
});

// Compare entered password with hashed password
userSchema.methods.comparePassword = async function (enteredPassword) {
    return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model("User", userSchema);
