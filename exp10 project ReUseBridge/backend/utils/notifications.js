const Notification = require("../models/Notification");

// Small helper to save an in-app notification without breaking main API flow
async function createNotification({ user, message, type = "info", link = "/dashboard" }) {
    try {
        if (!user || !message) return;
        await Notification.create({ user, message, type, link });
    } catch (error) {
        console.error("Notification creation failed:", error.message);
    }
}

module.exports = { createNotification };
