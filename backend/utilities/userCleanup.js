import nodeCron from "node-cron";
import { User } from "../models/user.model.js";
import { sendAutomaticAccountDeletedSuccessEmail } from "../mailtrap/emails.js";
import { connectDB } from "../database/connectDB.js";

const INACTIVE_MINUTES = 13;

// Deletes users who have been inactive for INACTIVE_MINUTES and emails them.
// Returns the number of deleted users. Used by both node-cron (local) and the
// /api/cron/cleanup endpoint (Vercel Cron or an external scheduler).
export const runUserCleanup = async () => {
    await connectDB();
    console.log("Running user account cleanup...");

    const accountExpireTime = new Date();
    accountExpireTime.setMinutes(accountExpireTime.getMinutes() - INACTIVE_MINUTES);

    const inactiveUsers = await User.find({ lastLogin: { $lt: accountExpireTime } });

    if (inactiveUsers.length === 0) {
        console.log("No users to be deleted.");
        return 0;
    }

    for (const user of inactiveUsers) {
        await sendAutomaticAccountDeletedSuccessEmail(user.email, user.name);
        await User.deleteOne({ _id: user._id });
        console.log(`User Deleted: ${user.name}`);
    }

    return inactiveUsers.length;
};

// For long-running servers only (local dev). Serverless platforms can't run in-process timers.
export const scheduleUserCleanup = () => {
    nodeCron.schedule(`*/${INACTIVE_MINUTES} * * * *`, async () => {
        try {
            await runUserCleanup();
        } catch (error) {
            console.error("Error during user cleanup:", error);
        }
    });
};