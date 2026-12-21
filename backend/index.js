// Long-running server entry point for local development (and any non-serverless host).
// On Vercel, api/index.js is used instead.
import app from "./app.js";
import { connectDB } from "./database/connectDB.js";
import { scheduleUserCleanup } from "./utilities/userCleanup.js";

const port = process.env.PORT || 5000;

scheduleUserCleanup();

app.listen(port, async () => {
    console.log("Server is running on port: ", port);
    try {
        await connectDB();
    } catch (error) {
        console.log("Error connection to MongoDB:", error.message);
        process.exit(1);
    }
});
