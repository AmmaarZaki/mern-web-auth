import "dotenv/config";
import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import path from "path";
import { connectDB } from "./database/connectDB.js";
import authRoutes from "./routes/auth.route.js";
import { runUserCleanup } from "./utilities/userCleanup.js";

const app = express();
const __dirname = path.resolve();

app.use(cors({
    origin: "http://localhost:5173",
    credentials: true,
}));
app.use(express.json());
app.use(cookieParser());

// Make sure MongoDB is connected before any auth route runs.
// The connection is cached, so on a warm serverless instance this is instant.
// (The cron route below connects on its own, after checking its secret.)
app.use("/api/auth", async (req, res, next) => {
    try {
        await connectDB();
        next();
    } catch (error) {
        console.error("Error connecting to MongoDB:", error.message);
        res.status(500).json({ success: false, message: "Database connection failed" });
    }
});

app.use("/api/auth", authRoutes);

// Called by Vercel Cron (or any external scheduler) to delete inactive users.
// Vercel sends "Authorization: Bearer <CRON_SECRET>" automatically when CRON_SECRET is set.
app.get("/api/cron/cleanup", async (req, res) => {
    const secret = process.env.CRON_SECRET;
    if (!secret || req.headers.authorization !== `Bearer ${secret}`) {
        return res.status(401).json({ success: false, message: "Unauthorized" });
    }

    try {
        const deleted = await runUserCleanup();
        res.status(200).json({ success: true, deleted });
    } catch (error) {
        console.error("Error during user cleanup:", error);
        res.status(500).json({ success: false, message: "Cleanup failed" });
    }
});

// On Vercel the frontend is served as static files by Vercel itself.
// Elsewhere (local production run, Render, etc.) Express serves the built frontend.
if (process.env.NODE_ENV === "production" && !process.env.VERCEL) {
    app.use(express.static(path.join(__dirname, "/frontend/dist")));

    app.get("*", (req, res) => {
        res.sendFile(path.resolve(__dirname, "frontend", "dist", "index.html"));
    });
}

export default app;
