const mongoose = require("mongoose");

const REPORT_REASONS = [
    "Inappropriate Content",
    "Spam / Fake Listing",
    "Misleading Details",
    "Already Unavailable",
    "Other",
];

// Stores user-submitted reports against item listings for admin review
const reportSchema = new mongoose.Schema(
    {
        item: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Item",
            required: true,
        },
        reporter: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        reason: {
            type: String,
            required: [true, "Please select a reason"],
            enum: REPORT_REASONS,
        },
        details: {
            type: String,
            trim: true,
            maxlength: [400, "Details cannot exceed 400 characters"],
            default: "",
        },
        status: {
            type: String,
            enum: ["Open", "Resolved", "Dismissed"],
            default: "Open",
        },
        resolvedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null,
        },
    },
    { timestamps: true }
);

reportSchema.index({ status: 1, createdAt: -1 });

const Report = mongoose.model("Report", reportSchema);

module.exports = { Report, REPORT_REASONS };
