import mongoose from "mongoose";

// Cache the connection across invocations so a warm serverless instance
// reuses it instead of opening a new connection on every request.
let connectionPromise = null;

export const connectDB = async () => {
    if (mongoose.connection.readyState === 1) {
        return mongoose.connection;
    }

    if (!connectionPromise) {
        connectionPromise = mongoose
            .connect(process.env.MONGO_URI, { bufferCommands: false })
            .then((m) => {
                console.log("MongoDB connected.");
                return m.connection;
            })
            .catch((error) => {
                connectionPromise = null; // allow a retry on the next request
                throw error;
            });
    }

    return connectionPromise;
};
