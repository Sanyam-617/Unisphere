const mongoose = require("mongoose");

const connectDB = async () => {
    try {
        const conn = await mongoose.connect(process.env.MONGO_URI);

        console.log(
            `MongoDB Connected: ${conn.connection.host}`
        );

        // Run database migration to standardise coordinator role to faculty
        const User = require("../models/User");
        const Club = require("../models/Club");

        try {
            const userRes = await User.updateMany(
                { role: "coordinator" },
                { $set: { role: "faculty" } }
            );
            if (userRes.modifiedCount > 0) {
                console.log(`Migration: Standardised ${userRes.modifiedCount} coordinator roles to faculty.`);
            }

            const clubCollection = Club.collection;
            const renameRes = await clubCollection.updateMany(
                { coordinator: { $exists: true } },
                { $rename: { coordinator: "advisor" } }
            );
            if (renameRes.modifiedCount > 0) {
                console.log(`Migration: Renamed coordinator field to advisor in ${renameRes.modifiedCount} clubs.`);
            }

            // Set approvalStatus based on isApproved for existing clubs
            const appResApproved = await Club.updateMany(
                { isApproved: true, approvalStatus: { $exists: false } },
                { $set: { approvalStatus: "approved" } }
            );
            if (appResApproved.modifiedCount > 0) {
                console.log(`Migration: Updated approvalStatus to approved for ${appResApproved.modifiedCount} clubs.`);
            }
            const appResPending = await Club.updateMany(
                { isApproved: false, approvalStatus: { $exists: false } },
                { $set: { approvalStatus: "pending" } }
            );
            if (appResPending.modifiedCount > 0) {
                console.log(`Migration: Updated approvalStatus to pending for ${appResPending.modifiedCount} clubs.`);
            }
        } catch (migrationError) {

            console.error("Migration warning:", migrationError.message);
        }
    } catch (error) {
        console.error("Database Connection Failed");
        console.error(error.message);

        process.exit(1);
    }
};

module.exports = connectDB;