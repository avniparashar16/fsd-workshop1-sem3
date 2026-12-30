const mongoose = require("mongoose");

// Simple database-backed in-app notifications (no email server needed)
const notificationSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        message: {
            type: String,
            required: true,
            trim: true,
            maxlength: 250,
        },
        type: {
            type: String,
            enum: [
                "request",
                "approved",
                "rejected",
                "cancelled",
                "handover",
                "reused",
                "admin",
                "info",
            ],
            default: "info",
        },
        link: {
            type: String,
            default: "/dashboard",
        },
        isRead: {
            type: Boolean,
            default: false,
        },
    },
    { timestamps: true }
);

notificationSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model("Notification", notificationSchema);
