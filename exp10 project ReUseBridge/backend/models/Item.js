const mongoose = require("mongoose");

const ITEM_CATEGORIES = [
    "Books",
    "Electronics",
    "Calculators",
    "Hostel Essentials",
    "Furniture",
    "Clothing",
    "Accessories",
    "Other",
];

const ITEM_CONDITIONS = ["New", "Like New", "Good", "Fair"];

// Six-stage lifecycle directly matching the Review 1 PPT
const ITEM_STATUSES = [
    "Available",
    "Requested",
    "Approved",
    "Handed Over",
    "Received",
    "Reused",
];

const itemSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: [true, "Item title is required"],
            trim: true,
            minlength: [2, "Title must be at least 2 characters"],
            maxlength: [100, "Title cannot exceed 100 characters"],
        },
        description: {
            type: String,
            required: [true, "Description is required"],
            trim: true,
            minlength: [5, "Description must be at least 5 characters"],
            maxlength: [800, "Description cannot exceed 800 characters"],
        },
        category: {
            type: String,
            required: [true, "Category is required"],
            enum: ITEM_CATEGORIES,
        },
        condition: {
            type: String,
            required: [true, "Condition is required"],
            enum: ITEM_CONDITIONS,
        },
        location: {
            type: String,
            required: [true, "Location is required"],
            trim: true,
            maxlength: [100, "Location cannot exceed 100 characters"],
        },
        imageUrl: {
            type: String,
            trim: true,
            default: "",
        },
        owner: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        status: {
            type: String,
            enum: ITEM_STATUSES,
            default: "Available",
        },
        // Links to the single winning request once the owner approves one
        approvedRequest: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Request",
            default: null,
        },
        approvedAt: {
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
        reusedAt: {
            type: Date,
            default: null,
        },
    },
    { timestamps: true }
);

itemSchema.index({ category: 1, status: 1 });
itemSchema.index({ owner: 1, createdAt: -1 });

const Item = mongoose.model("Item", itemSchema);

module.exports = {
    Item,
    ITEM_CATEGORIES,
    ITEM_CONDITIONS,
    ITEM_STATUSES,
};
