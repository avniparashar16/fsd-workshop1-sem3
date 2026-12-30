const express = require("express");
const mongoose = require("mongoose");
const Notification = require("../models/Notification");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

// GET /api/notifications — fetch logged-in user's notifications & unread count
router.get("/", protect, async (req, res) => {
    try {
        const [notifications, unreadCount] = await Promise.all([
            Notification.find({ user: req.user._id })
                .sort({ createdAt: -1 })
                .limit(30),
            Notification.countDocuments({ user: req.user._id, isRead: false }),
        ]);

        return res.json({ notifications, unreadCount });
    } catch (error) {
        console.error("Get notifications error:", error.message);
        return res.status(500).json({ message: "Could not load notifications." });
    }
});

// PATCH /api/notifications/read-all — mark every notification as read
router.patch("/read-all", protect, async (req, res) => {
    try {
        await Notification.updateMany(
            { user: req.user._id, isRead: false },
            { $set: { isRead: true } }
        );
        return res.json({ message: "All notifications marked as read." });
    } catch (error) {
        console.error("Read-all notifications error:", error.message);
        return res.status(500).json({ message: "Could not update notifications." });
    }
});

// PATCH /api/notifications/:id/read — mark one notification as read
router.patch("/:id/read", protect, async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ message: "Invalid notification ID." });
        }

        const notification = await Notification.findOneAndUpdate(
            { _id: req.params.id, user: req.user._id },
            { $set: { isRead: true } },
            { returnDocument: "after" }
        );

        if (!notification) {
            return res.status(404).json({ message: "Notification not found." });
        }

        return res.json({ notification });
    } catch (error) {
        console.error("Read notification error:", error.message);
        return res.status(500).json({ message: "Could not update notification." });
    }
});

module.exports = router;
