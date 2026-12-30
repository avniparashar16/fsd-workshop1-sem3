const express = require("express");
const mongoose = require("mongoose");
const User = require("../models/User");
const { Item } = require("../models/Item");
const { Request } = require("../models/Request");
const { Report, REPORT_REASONS } = require("../models/Report");
const { protect, requireAdmin } = require("../middleware/authMiddleware");
const { createNotification } = require("../utils/notifications");

const router = express.Router();

// GET /api/reports/reasons — list valid report reasons for the UI dropdown
router.get("/reports/reasons", (req, res) => {
    res.json({ reasons: REPORT_REASONS });
});

// POST /api/reports — any logged-in user can report an inappropriate listing
router.post("/reports", protect, async (req, res) => {
    try {
        const { itemId, reason, details } = req.body;

        if (!itemId || !mongoose.Types.ObjectId.isValid(itemId)) {
            return res.status(400).json({ message: "Valid item ID is required." });
        }

        const item = await Item.findById(itemId);
        if (!item) {
            return res.status(404).json({ message: "Item not found." });
        }

        if (item.owner.toString() === req.user._id.toString()) {
            return res.status(400).json({ message: "You cannot report your own listing." });
        }

        const existingOpen = await Report.findOne({
            item: item._id,
            reporter: req.user._id,
            status: "Open",
        });

        if (existingOpen) {
            return res.status(409).json({
                message: "You have already submitted an open report for this item.",
            });
        }

        const report = await Report.create({
            item: item._id,
            reporter: req.user._id,
            reason,
            details: (details || "").trim(),
        });

        return res.status(201).json({
            message: "Report submitted for admin review. Thank you.",
            report,
        });
    } catch (error) {
        if (error.name === "ValidationError") {
            const firstError = Object.values(error.errors)[0]?.message || "Invalid report details.";
            return res.status(400).json({ message: firstError });
        }
        console.error("Create report error:", error.message);
        return res.status(500).json({ message: "Could not submit report." });
    }
});

// GET /api/admin/overview — admin dashboard counts, reports, listings, and users
router.get("/admin/overview", protect, requireAdmin, async (req, res) => {
    try {
        const [
            totalUsers,
            totalItems,
            reusedItems,
            openReportsCount,
            reports,
            items,
            users,
        ] = await Promise.all([
            User.countDocuments(),
            Item.countDocuments(),
            Item.countDocuments({ status: "Reused" }),
            Report.countDocuments({ status: "Open" }),
            Report.find()
                .sort({ status: 1, createdAt: -1 })
                .populate("item", "title category status owner location")
                .populate("reporter", "name email"),
            Item.find()
                .sort({ createdAt: -1 })
                .populate("owner", "name email location"),
            User.find()
                .sort({ createdAt: -1 })
                .select("-password"),
        ]);

        return res.json({
            stats: {
                totalUsers,
                totalItems,
                reusedItems,
                openReportsCount,
            },
            reports,
            items,
            users,
        });
    } catch (error) {
        console.error("Admin overview error:", error.message);
        return res.status(500).json({ message: "Could not load admin overview." });
    }
});

// PATCH /api/admin/reports/:id — mark a report resolved or dismissed
router.patch("/admin/reports/:id", protect, requireAdmin, async (req, res) => {
    try {
        const { action } = req.body;
        if (!["resolve", "dismiss"].includes(action)) {
            return res.status(400).json({ message: "Action must be 'resolve' or 'dismiss'." });
        }

        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ message: "Invalid report ID." });
        }

        const nextStatus = action === "resolve" ? "Resolved" : "Dismissed";
        const report = await Report.findByIdAndUpdate(
            req.params.id,
            { $set: { status: nextStatus, resolvedBy: req.user._id } },
            { returnDocument: "after" }
        );

        if (!report) {
            return res.status(404).json({ message: "Report not found." });
        }

        return res.json({
            message: `Report marked as ${nextStatus}.`,
            report,
        });
    } catch (error) {
        console.error("Admin report update error:", error.message);
        return res.status(500).json({ message: "Could not update report." });
    }
});

// DELETE /api/admin/items/:id — remove a reported/inappropriate listing & notify owner
router.delete("/admin/items/:id", protect, requireAdmin, async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ message: "Invalid item ID." });
        }

        const item = await Item.findById(req.params.id);
        if (!item) {
            return res.status(404).json({ message: "Item not found." });
        }

        await Promise.all([
            Report.updateMany(
                { item: item._id, status: "Open" },
                { $set: { status: "Resolved", resolvedBy: req.user._id } }
            ),
            Request.deleteMany({ item: item._id }),
            Item.deleteOne({ _id: item._id }),
        ]);

        await createNotification({
            user: item.owner,
            type: "admin",
            message: `Your listing "${item.title}" was removed by an admin during moderation review.`,
            link: "/dashboard",
        });

        return res.json({ message: "Listing removed and open reports resolved." });
    } catch (error) {
        console.error("Admin delete item error:", error.message);
        return res.status(500).json({ message: "Could not remove listing." });
    }
});

module.exports = router;
