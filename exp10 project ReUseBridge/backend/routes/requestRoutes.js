const express = require("express");
const mongoose = require("mongoose");
const { Item } = require("../models/Item");
const { Request } = require("../models/Request");
const { protect } = require("../middleware/authMiddleware");
const { createNotification } = require("../utils/notifications");

const router = express.Router();

// POST /api/requests — requester asks for an available item
router.post("/", protect, async (req, res) => {
    try {
        const itemId = req.body.itemId;
        const message = (req.body.message || "").trim();

        if (!itemId || !mongoose.Types.ObjectId.isValid(itemId)) {
            return res.status(400).json({ message: "Valid item ID is required." });
        }

        const item = await Item.findById(itemId);
        if (!item) {
            return res.status(404).json({ message: "Item not found." });
        }

        if (item.owner.toString() === req.user._id.toString()) {
            return res.status(400).json({ message: "You cannot request your own item." });
        }

        if (!["Available", "Requested"].includes(item.status) || item.approvedRequest) {
            return res.status(409).json({
                message: "This item is no longer available for requests.",
            });
        }

        // Friendly check before DB partial unique index safeguard
        const duplicate = await Request.findOne({
            item: item._id,
            requester: req.user._id,
            status: { $in: ["Pending", "Approved"] },
        });
        if (duplicate) {
            return res.status(409).json({
                message: "You already have an active request for this item.",
            });
        }

        const request = await Request.create({
            item: item._id,
            requester: req.user._id,
            owner: item.owner,
            message,
            status: "Pending",
        });

        // Move item from Available -> Requested atomically if still Available
        await Item.findOneAndUpdate(
            { _id: item._id, status: "Available", approvedRequest: null },
            { $set: { status: "Requested" } }
        );

        await createNotification({
            user: item.owner,
            type: "request",
            message: `${req.user.name} requested your item "${item.title}".`,
            link: "/requests",
        });

        await request.populate([
            { path: "item", select: "title category condition location status imageUrl" },
            { path: "owner", select: "name location" },
            { path: "requester", select: "name location" },
        ]);

        return res.status(201).json({
            message: "Request sent to the owner.",
            request,
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                message: "You already have an active request for this item.",
            });
        }
        if (error.name === "ValidationError") {
            const firstError = Object.values(error.errors)[0]?.message || "Invalid request.";
            return res.status(400).json({ message: firstError });
        }
        console.error("Create request error:", error.message);
        return res.status(500).json({ message: "Could not submit request." });
    }
});

// GET /api/requests — fetch sent and/or received requests for logged-in user
router.get("/", protect, async (req, res) => {
    try {
        const type = (req.query.type || "").toLowerCase();

        const populateFields = [
            {
                path: "item",
                select: "title category condition location status imageUrl approvedRequest handedOverAt receivedAt reusedAt",
            },
            { path: "requester", select: "name email location" },
            { path: "owner", select: "name email location" },
        ];

        // Hide the other person's email unless request is Approved or Completed
        function hidePrivateEmails(list, role) {
            return list.map((doc) => {
                const obj = doc.toObject();
                const isRevealed = ["Approved", "Completed"].includes(obj.status);
                if (!isRevealed) {
                    if (role === "received" && obj.requester) delete obj.requester.email;
                    if (role === "sent" && obj.owner) delete obj.owner.email;
                }
                return obj;
            });
        }

        if (type === "sent") {
            const sent = await Request.find({ requester: req.user._id })
                .sort({ createdAt: -1 })
                .populate(populateFields);
            return res.json({ requests: hidePrivateEmails(sent, "sent") });
        }

        if (type === "received") {
            const received = await Request.find({ owner: req.user._id })
                .sort({ createdAt: -1 })
                .populate(populateFields);
            return res.json({ requests: hidePrivateEmails(received, "received") });
        }

        const [sent, received] = await Promise.all([
            Request.find({ requester: req.user._id })
                .sort({ createdAt: -1 })
                .populate(populateFields),
            Request.find({ owner: req.user._id })
                .sort({ createdAt: -1 })
                .populate(populateFields),
        ]);

        return res.json({
            sent: hidePrivateEmails(sent, "sent"),
            received: hidePrivateEmails(received, "received"),
        });
    } catch (error) {
        console.error("Get requests error:", error.message);
        return res.status(500).json({ message: "Could not load requests." });
    }
});

// PATCH /api/requests/:id/respond — owner approves or rejects a pending request
// Enforces SINGLE APPROVAL atomically at both app and database levels.
router.patch("/:id/respond", protect, async (req, res) => {
    try {
        const { action } = req.body;
        if (!["approve", "reject"].includes(action)) {
            return res.status(400).json({ message: "Action must be 'approve' or 'reject'." });
        }

        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ message: "Invalid request ID." });
        }

        const request = await Request.findById(req.params.id);
        if (!request) {
            return res.status(404).json({ message: "Request not found." });
        }

        if (request.owner.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: "Only the item owner can respond to this request." });
        }

        if (request.status !== "Pending") {
            return res.status(409).json({
                message: `This request has already been ${request.status.toLowerCase()}.`,
            });
        }

        const now = new Date();

        if (action === "approve") {
            // Step 1: Atomically lock the item ONLY if no request is approved yet.
            // If two approve requests arrive simultaneously, MongoDB guarantees only ONE succeeds.
            const lockedItem = await Item.findOneAndUpdate(
                {
                    _id: request.item,
                    owner: req.user._id,
                    status: { $in: ["Available", "Requested"] },
                    approvedRequest: null,
                },
                {
                    $set: {
                        status: "Approved",
                        approvedRequest: request._id,
                        approvedAt: now,
                    },
                },
                { returnDocument: "after" }
            );

            if (!lockedItem) {
                return res.status(409).json({
                    message: "Another request has already been approved for this item.",
                });
            }

            // Step 2: Atomically mark this request Approved (backed by unique partial index)
            let approvedRequest;
            try {
                approvedRequest = await Request.findOneAndUpdate(
                    { _id: request._id, status: "Pending" },
                    { $set: { status: "Approved", respondedAt: now } },
                    { returnDocument: "after" }
                );
            } catch (dbErr) {
                // Roll back item lock if unique index blocked duplicate approval
                await Item.findOneAndUpdate(
                    { _id: lockedItem._id, approvedRequest: request._id },
                    { $set: { status: "Requested", approvedRequest: null, approvedAt: null } }
                );
                if (dbErr.code === 11000) {
                    return res.status(409).json({
                        message: "Only one request can be approved per item.",
                    });
                }
                throw dbErr;
            }

            // If requester cancelled at the exact same millisecond, roll back the item lock
            if (!approvedRequest) {
                const remainingPending = await Request.countDocuments({
                    item: lockedItem._id,
                    status: "Pending",
                });
                await Item.findOneAndUpdate(
                    { _id: lockedItem._id, approvedRequest: request._id },
                    {
                        $set: {
                            status: remainingPending > 0 ? "Requested" : "Available",
                            approvedRequest: null,
                            approvedAt: null,
                        },
                    }
                );
                return res.status(409).json({
                    message: "This request is no longer pending.",
                });
            }

            // Step 3: Automatically reject all other pending requests for this item
            const otherPending = await Request.find({
                item: lockedItem._id,
                _id: { $ne: request._id },
                status: "Pending",
            }).select("_id requester");

            if (otherPending.length > 0) {
                await Request.updateMany(
                    {
                        item: lockedItem._id,
                        _id: { $ne: request._id },
                        status: "Pending",
                    },
                    { $set: { status: "Rejected", respondedAt: now } }
                );

                await Promise.all(
                    otherPending.map((other) =>
                        createNotification({
                            user: other.requester,
                            type: "rejected",
                            message: `Your request for "${lockedItem.title}" was closed because another request was approved.`,
                            link: "/requests",
                        })
                    )
                );
            }

            await createNotification({
                user: request.requester,
                type: "approved",
                message: `Your request for "${lockedItem.title}" was approved! Coordinate local handover with the owner.`,
                link: `/items/${lockedItem._id}`,
            });

            return res.json({
                message: "Request approved. Other pending requests were declined automatically.",
                request: approvedRequest,
                itemStatus: lockedItem.status,
            });
        }

        // action === "reject"
        const rejectedRequest = await Request.findOneAndUpdate(
            { _id: request._id, status: "Pending" },
            { $set: { status: "Rejected", respondedAt: now } },
            { returnDocument: "after" }
        );

        if (!rejectedRequest) {
            return res.status(409).json({ message: "This request is no longer pending." });
        }

        // If no other pending request exists, return the item to Available
        const remainingPending = await Request.countDocuments({
            item: request.item,
            status: "Pending",
        });

        let item = await Item.findById(request.item);
        if (item && remainingPending === 0 && !item.approvedRequest && item.status === "Requested") {
            item = await Item.findOneAndUpdate(
                { _id: item._id, status: "Requested", approvedRequest: null },
                { $set: { status: "Available" } },
                { returnDocument: "after" }
            );
        }

        await createNotification({
            user: request.requester,
            type: "rejected",
            message: `Your request for "${item?.title || "an item"}" was declined by the owner.`,
            link: "/requests",
        });

        return res.json({
            message: "Request declined.",
            request: rejectedRequest,
            itemStatus: item?.status || "Available",
        });
    } catch (error) {
        console.error("Respond request error:", error.message);
        return res.status(500).json({ message: "Could not update request." });
    }
});

// PATCH /api/requests/:id/cancel — requester cancels their pending request
router.patch("/:id/cancel", protect, async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ message: "Invalid request ID." });
        }

        const request = await Request.findById(req.params.id);
        if (!request) {
            return res.status(404).json({ message: "Request not found." });
        }

        if (request.requester.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: "You can only cancel your own requests." });
        }

        const cancelled = await Request.findOneAndUpdate(
            { _id: request._id, status: "Pending" },
            { $set: { status: "Cancelled", respondedAt: new Date() } },
            { returnDocument: "after" }
        );

        if (!cancelled) {
            return res.status(409).json({ message: "Only pending requests can be cancelled." });
        }

        const remainingPending = await Request.countDocuments({
            item: request.item,
            status: "Pending",
        });

        let item = await Item.findById(request.item);
        if (item && remainingPending === 0 && !item.approvedRequest && item.status === "Requested") {
            item = await Item.findOneAndUpdate(
                { _id: item._id, status: "Requested", approvedRequest: null },
                { $set: { status: "Available" } },
                { returnDocument: "after" }
            );
        }

        await createNotification({
            user: request.owner,
            type: "cancelled",
            message: `${req.user.name} cancelled their request for "${item?.title || "your item"}".`,
            link: "/requests",
        });

        return res.json({
            message: "Request cancelled.",
            request: cancelled,
            itemStatus: item?.status || "Available",
        });
    } catch (error) {
        console.error("Cancel request error:", error.message);
        return res.status(500).json({ message: "Could not cancel request." });
    }
});

// PATCH /api/requests/:id/handover — owner marks an approved item as Handed Over
router.patch("/:id/handover", protect, async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ message: "Invalid request ID." });
        }

        const request = await Request.findById(req.params.id);
        if (!request) {
            return res.status(404).json({ message: "Request not found." });
        }

        if (request.owner.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: "Only the item owner can confirm handover." });
        }

        if (request.status !== "Approved") {
            return res.status(409).json({ message: "Only an approved request can be handed over." });
        }

        const now = new Date();
        const updatedItem = await Item.findOneAndUpdate(
            {
                _id: request.item,
                owner: req.user._id,
                approvedRequest: request._id,
                status: "Approved",
            },
            {
                $set: {
                    status: "Handed Over",
                    handedOverAt: now,
                },
            },
            { returnDocument: "after" }
        );

        if (!updatedItem) {
            return res.status(409).json({
                message: "Item is not currently in the Approved stage.",
            });
        }

        request.handedOverAt = now;
        await request.save();

        await createNotification({
            user: request.requester,
            type: "handover",
            message: `"${updatedItem.title}" has been marked Handed Over. Please confirm receipt once you have it!`,
            link: `/items/${updatedItem._id}`,
        });

        return res.json({
            message: "Item marked as Handed Over. Waiting for receiver confirmation.",
            request,
            itemStatus: updatedItem.status,
        });
    } catch (error) {
        console.error("Handover error:", error.message);
        return res.status(500).json({ message: "Could not mark item as handed over." });
    }
});

// PATCH /api/requests/:id/receive — receiver confirms receipt:
// records receivedAt milestone (Received stage) and completes item as Reused.
router.patch("/:id/receive", protect, async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ message: "Invalid request ID." });
        }

        const request = await Request.findById(req.params.id);
        if (!request) {
            return res.status(404).json({ message: "Request not found." });
        }

        if (request.requester.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: "Only the approved receiver can confirm receipt." });
        }

        if (request.status !== "Approved") {
            return res.status(409).json({ message: "This request cannot be marked as received." });
        }

        const now = new Date();
        // Record the Received milestone timestamp and finalize the item as Reused
        const updatedItem = await Item.findOneAndUpdate(
            {
                _id: request.item,
                approvedRequest: request._id,
                status: "Handed Over",
            },
            {
                $set: {
                    status: "Reused",
                    receivedAt: now,
                    reusedAt: now,
                },
            },
            { returnDocument: "after" }
        );

        if (!updatedItem) {
            return res.status(409).json({
                message: "The owner needs to mark this item as Handed Over before you can confirm receipt.",
            });
        }

        request.status = "Completed";
        request.receivedAt = now;
        await request.save();

        await createNotification({
            user: request.owner,
            type: "reused",
            message: `${req.user.name} confirmed receipt of "${updatedItem.title}". One reuse has been recorded!`,
            link: `/items/${updatedItem._id}`,
        });

        return res.json({
            message: "Receipt confirmed! Reuse has been recorded on ReUseBridge.",
            request,
            itemStatus: updatedItem.status,
            receivedAt: updatedItem.receivedAt,
            reusedAt: updatedItem.reusedAt,
        });
    } catch (error) {
        console.error("Confirm receipt error:", error.message);
        return res.status(500).json({ message: "Could not confirm receipt." });
    }
});

module.exports = router;
