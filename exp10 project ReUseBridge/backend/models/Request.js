const mongoose = require("mongoose");

const REQUEST_STATUSES = [
    "Pending",
    "Approved",
    "Rejected",
    "Cancelled",
    "Completed",
];

// Stores each individual user's request for an item.
// Item lifecycle status lives separately in Item.status.
const requestSchema = new mongoose.Schema(
    {
        item: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Item",
            required: true,
        },
        requester: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        owner: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        message: {
            type: String,
            trim: true,
            maxlength: [300, "Message cannot exceed 300 characters"],
            default: "",
        },
        status: {
            type: String,
            enum: REQUEST_STATUSES,
            default: "Pending",
        },
        respondedAt: {
            type: Date,
            default: null,
        },
        handedOverAt: {
            type: Date,
            default: null,
        },
        receivedAt: {
            type: Date,
            default: null,
        },
    },
    { timestamps: true }
);

// Database-level safeguard 1:
// Only ONE Approved or Completed request can ever exist per item.
requestSchema.index(
    { item: 1 },
    {
        unique: true,
        partialFilterExpression: { status: { $in: ["Approved", "Completed"] } },
        name: "unique_approved_request_per_item",
    }
);

// Database-level safeguard 2:
// A user cannot have two active (Pending or Approved) requests on the same item.
requestSchema.index(
    { item: 1, requester: 1 },
    {
        unique: true,
        partialFilterExpression: { status: { $in: ["Pending", "Approved"] } },
        name: "unique_active_request_per_user_item",
    }
);

const Request = mongoose.model("Request", requestSchema);

module.exports = { Request, REQUEST_STATUSES };
