const express = require("express");
const mongoose = require("mongoose");
const { Item, ITEM_CATEGORIES, ITEM_CONDITIONS } = require("../models/Item");
const { Request } = require("../models/Request");
const { Report } = require("../models/Report");
const { protect, optionalAuth } = require("../middleware/authMiddleware");

const router = express.Router();

// Escape special characters so user search input works safely in MongoDB regex
function escapeRegex(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Allow only safe http/https image URLs (or empty string)
function sanitizeImageUrl(raw) {
    const trimmed = (raw || "").trim();
    if (!trimmed) return "";
    try {
        const parsed = new URL(trimmed);
        if (parsed.protocol === "http:" || parsed.protocol === "https:") {
            return trimmed;
        }
        return null;
    } catch {
        return null;
    }
}

// GET /api/items/meta — category & condition dropdown lists
router.get("/meta", (req, res) => {
    res.json({ categories: ITEM_CATEGORIES, conditions: ITEM_CONDITIONS });
});

// GET /api/items/stats — public community stats & Chart.js category aggregation
router.get("/stats", async (req, res) => {
    try {
        const [statusAgg, categoryAgg, pendingRequests, recentItems] = await Promise.all([
            Item.aggregate([
                { $group: { _id: "$status", count: { $sum: 1 } } },
            ]),
            Item.aggregate([
                {
                    $group: {
                        _id: "$category",
                        total: { $sum: 1 },
                        available: {
                            $sum: { $cond: [{ $eq: ["$status", "Available"] }, 1, 0] },
                        },
                        reused: {
                            $sum: { $cond: [{ $eq: ["$status", "Reused"] }, 1, 0] },
                        },
                    },
                },
                { $sort: { total: -1 } },
            ]),
            Request.countDocuments({ status: "Pending" }),
            Item.find()
                .sort({ updatedAt: -1 })
                .limit(6)
                .select("title category status location updatedAt reusedAt")
                .populate("owner", "name"),
        ]);

        const statusCounts = {};
        let totalListed = 0;
        for (const row of statusAgg) {
            statusCounts[row._id] = row.count;
            totalListed += row.count;
        }

        const byCategory = categoryAgg.map((row) => ({
            category: row._id,
            total: row.total,
            available: row.available,
            reused: row.reused,
        }));

        const recentActivity = recentItems.map((item) => ({
            _id: item._id,
            title: item.title,
            category: item.category,
            status: item.status,
            location: item.location,
            ownerName: item.owner?.name || "Community Member",
            timestamp: item.reusedAt || item.updatedAt,
        }));

        return res.json({
            totalListed,
            available: statusCounts["Available"] || 0,
            requested: statusCounts["Requested"] || 0,
            approved: statusCounts["Approved"] || 0,
            handedOver: statusCounts["Handed Over"] || 0,
            reused: statusCounts["Reused"] || 0, // Only confirmed reuses
            pendingRequests,
            byCategory,
            recentActivity,
        });
    } catch (error) {
        console.error("Stats error:", error.message);
        return res.status(500).json({ message: "Could not load community statistics." });
    }
});

// GET /api/items/my-stats — personal stats for logged-in user's dashboard
router.get("/my-stats", protect, async (req, res) => {
    try {
        const userId = req.user._id;
        const [
            myListed,
            myAvailable,
            myReusedShared,
            myReusedReceived,
            myPendingIncoming,
            myPendingSent,
            myActiveHandovers,
        ] = await Promise.all([
            Item.countDocuments({ owner: userId }),
            Item.countDocuments({ owner: userId, status: "Available" }),
            Item.countDocuments({ owner: userId, status: "Reused" }),
            Request.countDocuments({ requester: userId, status: "Completed" }),
            Request.countDocuments({ owner: userId, status: "Pending" }),
            Request.countDocuments({ requester: userId, status: "Pending" }),
            Item.countDocuments({
                owner: userId,
                status: { $in: ["Approved", "Handed Over"] },
            }),
        ]);

        return res.json({
            myListed,
            myAvailable,
            myReusedShared,
            myReusedReceived,
            myPendingIncoming,
            myPendingSent,
            myActiveHandovers,
        });
    } catch (error) {
        console.error("Personal stats error:", error.message);
        return res.status(500).json({ message: "Could not load your dashboard stats." });
    }
});

// GET /api/items — browse, search, and filter items
router.get("/", async (req, res) => {
    try {
        const filter = {};
        const search =
            typeof req.query.search === "string"
                ? req.query.search.trim()
                : "";
        const category = (req.query.category || "").trim();
        const condition = (req.query.condition || "").trim();
        const status = (req.query.status || "").trim();
        const availableOnly = req.query.availableOnly === "true";
        const owner = (req.query.owner || "").trim();

        if (search) {
            const tokens = search.split(/\s+/).filter(Boolean);
            const searchConditions = tokens.map((token) => {
                const safeRegex = new RegExp(escapeRegex(token), "i");
                return {
                    $or: [
                        { title: safeRegex },
                        { description: safeRegex },
                        { location: safeRegex },
                        { category: safeRegex },
                    ],
                };
            });

            if (searchConditions.length > 0) {
                filter.$and = (filter.$and || []).concat(searchConditions);
            }
        }

        if (category && category !== "All") {
            filter.category = category;
        }

        if (condition && condition !== "All") {
            filter.condition = condition;
        }

        if (availableOnly) {
            // Show items still open for requests (not yet approved/handed over/reused)
            filter.status = { $in: ["Available", "Requested"] };
        } else if (status && status !== "All") {
            filter.status = status;
        }

        if (owner) {
            if (!mongoose.Types.ObjectId.isValid(owner)) {
                return res.status(400).json({ message: "Invalid owner ID." });
            }
            filter.owner = owner;
        }

        const items = await Item.find(filter)
            .sort({ createdAt: -1 })
            .populate("owner", "name location");

        return res.json({ count: items.length, items });
    } catch (error) {
        console.error("Get items error:", error.message);
        return res.status(500).json({ message: "Could not fetch items." });
    }
});

// GET /api/items/:id — item details + optional logged-in user's request info
router.get("/:id", optionalAuth, async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ message: "Invalid item ID." });
        }

        const item = await Item.findById(req.params.id)
            .populate("owner", "name location email createdAt");

        if (!item) {
            return res.status(404).json({ message: "Item not found." });
        }

        const isOwner = req.user && item.owner._id.toString() === req.user._id.toString();
        const isAdmin = req.user && req.user.role === "admin";

        // Hide owner's email from anonymous visitors or non-involved users for privacy
        const itemData = item.toObject();
        let myRequest = null;
        let pendingRequestsCount = 0;
        let approvedRequest = null;

        if (req.user) {
            if (!isOwner) {
                myRequest = await Request.findOne({
                    item: item._id,
                    requester: req.user._id,
                })
                    .sort({ createdAt: -1 })
                    .populate("requester", "name location");
            }

            if (isOwner || isAdmin) {
                pendingRequestsCount = await Request.countDocuments({
                    item: item._id,
                    status: "Pending",
                });
                if (item.approvedRequest) {
                    approvedRequest = await Request.findById(item.approvedRequest)
                        .populate("requester", "name email location");
                }
            }
        }

        const isApprovedRequester =
            req.user &&
            myRequest &&
            ["Approved", "Completed"].includes(myRequest.status);

        if (!isOwner && !isAdmin && !isApprovedRequester && itemData.owner) {
            delete itemData.owner.email;
        }

        return res.json({
            item: itemData,
            myRequest,
            pendingRequestsCount,
            approvedRequest,
        });
    } catch (error) {
        console.error("Get item detail error:", error.message);
        return res.status(500).json({ message: "Could not load item details." });
    }
});

// POST /api/items — create a new listing
router.post("/", protect, async (req, res) => {
    try {
        const title = (req.body.title || "").trim();
        const description = (req.body.description || "").trim();
        const category = (req.body.category || "").trim();
        const condition = (req.body.condition || "").trim();
        const location = (req.body.location || req.user.location || "").trim();
        const safeImageUrl = sanitizeImageUrl(req.body.imageUrl);

        if (!title || !description || !category || !condition || !location) {
            return res.status(400).json({
                message: "Title, description, category, condition, and location are required.",
            });
        }

        if (safeImageUrl === null) {
            return res.status(400).json({
                message: "Image URL must start with http:// or https:// (or leave it blank).",
            });
        }

        const item = await Item.create({
            title,
            description,
            category,
            condition,
            location,
            imageUrl: safeImageUrl,
            owner: req.user._id,
            status: "Available",
        });

        await item.populate("owner", "name location");

        return res.status(201).json({
            message: "Item listed successfully.",
            item,
        });
    } catch (error) {
        if (error.name === "ValidationError") {
            const firstError = Object.values(error.errors)[0]?.message || "Invalid item details.";
            return res.status(400).json({ message: firstError });
        }
        console.error("Create item error:", error.message);
        return res.status(500).json({ message: "Could not create item listing." });
    }
});

// PUT /api/items/:id — owner edits their listing details
router.put("/:id", protect, async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ message: "Invalid item ID." });
        }

        const item = await Item.findById(req.params.id);
        if (!item) {
            return res.status(404).json({ message: "Item not found." });
        }

        if (item.owner.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: "You can only edit your own listings." });
        }

        if (item.status === "Reused") {
            return res.status(400).json({ message: "Completed reused items cannot be edited." });
        }

        const safeImageUrl = sanitizeImageUrl(req.body.imageUrl ?? item.imageUrl);
        if (safeImageUrl === null) {
            return res.status(400).json({
                message: "Image URL must start with http:// or https:// (or leave it blank).",
            });
        }

        // Never let edit overwrite owner, status, or approvedRequest
        if (req.body.title !== undefined) item.title = req.body.title.trim();
        if (req.body.description !== undefined) item.description = req.body.description.trim();
        if (req.body.category !== undefined) item.category = req.body.category.trim();
        if (req.body.condition !== undefined) item.condition = req.body.condition.trim();
        if (req.body.location !== undefined) item.location = req.body.location.trim();
        item.imageUrl = safeImageUrl;

        await item.save();
        await item.populate("owner", "name location");

        return res.json({
            message: "Item updated successfully.",
            item,
        });
    } catch (error) {
        if (error.name === "ValidationError") {
            const firstError = Object.values(error.errors)[0]?.message || "Invalid item details.";
            return res.status(400).json({ message: firstError });
        }
        console.error("Update item error:", error.message);
        return res.status(500).json({ message: "Could not update item." });
    }
});

// DELETE /api/items/:id — owner or admin removes listing
router.delete("/:id", protect, async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ message: "Invalid item ID." });
        }

        const item = await Item.findById(req.params.id);
        if (!item) {
            return res.status(404).json({ message: "Item not found." });
        }

        const isOwner = item.owner.toString() === req.user._id.toString();
        const isAdmin = req.user.role === "admin";

        if (!isOwner && !isAdmin) {
            return res.status(403).json({ message: "You are not allowed to delete this item." });
        }

        if (item.status === "Reused" && !isAdmin) {
            return res.status(400).json({
                message: "Completed reused listings stay recorded in community impact history.",
            });
        }

        await Promise.all([
            Request.deleteMany({ item: item._id }),
            Report.deleteMany({ item: item._id }),
            Item.deleteOne({ _id: item._id }),
        ]);

        return res.json({ message: "Item listing deleted." });
    } catch (error) {
        console.error("Delete item error:", error.message);
        return res.status(500).json({ message: "Could not delete item." });
    }
});

module.exports = router;
