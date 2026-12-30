// ReUseBridge Backend Server
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config();

// Import route modules
const authRoutes = require("./routes/authRoutes");
const itemRoutes = require("./routes/itemRoutes");
const requestRoutes = require("./routes/requestRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const adminRoutes = require("./routes/adminRoutes");

const app = express();

// Enable middleware
app.use(cors());
app.use(express.json({ limit: "1mb" }));

// Health check route
app.get("/", (req, res) => {
    res.json({
        name: "ReUseBridge API",
        status: "running",
        message: "ReUseBridge Backend is Running!",
    });
});

// Mount API routes
app.use("/api/auth", authRoutes);
app.use("/api/items", itemRoutes);
app.use("/api/requests", requestRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api", adminRoutes);

// 404 handler for unknown routes (Express 5 compatible)
app.use((req, res) => {
    res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
});

// Centralized error handler
app.use((err, req, res, next) => {
    console.error("Unhandled server error:", err.message);
    if (res.headersSent) return next(err);
    res.status(err.status || 500).json({
        message: err.message || "Something went wrong on the server.",
    });
});

const PORT = process.env.PORT || 5000;

// Start server only after connecting to MongoDB
async function startServer() {
    if (!process.env.MONGO_URI) {
        console.error("MONGO_URI is missing in backend/.env");
        process.exit(1);
    }
    if (!process.env.JWT_SECRET) {
        console.error("JWT_SECRET is missing in backend/.env");
        process.exit(1);
    }

    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log("MongoDB Connected Successfully!");

        app.listen(PORT, () => {
            console.log(`Server is running on port ${PORT}`);
        });
    } catch (error) {
        console.error("MongoDB Connection Failed:");
        console.error(error.message.replace(/mongodb(\+srv)?:\/\/\S+/gi, "[REDACTED]"));
        process.exit(1);
    }
}

// Allow importing app for local automated verification without double-starting
if (require.main === module) {
    startServer();
}

module.exports = { app, startServer };
