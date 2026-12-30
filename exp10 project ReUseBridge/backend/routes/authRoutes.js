const express = require("express");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { Item } = require("../models/Item");
const { Request } = require("../models/Request");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

// Create a signed JWT containing user ID and role
function generateToken(user) {
    return jwt.sign(
        { id: user._id, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: "7d" }
    );
}

// Keep user payloads safe and consistent across endpoints
function formatUser(user) {
    return {
        _id: user._id,
        name: user.name,
        email: user.email,
        location: user.location || "",
        role: user.role,
        createdAt: user.createdAt,
    };
}

// POST /api/auth/register — always creates a regular "user" account
router.post("/register", async (req, res) => {
    try {
        const name = (req.body.name || "").trim();
        const email = (req.body.email || "").trim().toLowerCase();
        const password = req.body.password || "";
        const location = (req.body.location || "").trim();

        if (!name || !email || !password) {
            return res.status(400).json({ message: "Name, email, and password are required." });
        }

        if (password.length < 6) {
            return res.status(400).json({ message: "Password must be at least 6 characters long." });
        }

        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(409).json({ message: "An account with this email already exists." });
        }

        // Security rule: never accept "role" from client input
        const user = await User.create({
            name,
            email,
            password,
            location,
            role: "user",
        });

        const token = generateToken(user);
        return res.status(201).json({
            message: "Account created successfully.",
            token,
            user: formatUser(user),
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ message: "An account with this email already exists." });
        }
        if (error.name === "ValidationError") {
            const firstError = Object.values(error.errors)[0]?.message || "Invalid input.";
            return res.status(400).json({ message: firstError });
        }
        console.error("Register error:", error.message);
        return res.status(500).json({ message: "Could not register account." });
    }
});

// POST /api/auth/login — verify credentials and return JWT
router.post("/login", async (req, res) => {
    try {
        const email = (req.body.email || "").trim().toLowerCase();
        const password = req.body.password || "";

        if (!email || !password) {
            return res.status(400).json({ message: "Email and password are required." });
        }

        const user = await User.findOne({ email }).select("+password");
        if (!user) {
            return res.status(401).json({ message: "Invalid email or password." });
        }

        const isMatch = await user.comparePassword(password);
        if (!isMatch) {
            return res.status(401).json({ message: "Invalid email or password." });
        }

        const token = generateToken(user);
        return res.json({
            message: "Logged in successfully.",
            token,
            user: formatUser(user),
        });
    } catch (error) {
        console.error("Login error:", error.message);
        return res.status(500).json({ message: "Could not log in right now." });
    }
});

// GET /api/auth/me — get logged-in user details and basic activity summary
router.get("/me", protect, async (req, res) => {
    try {
        const userId = req.user._id;
        const [listedCount, reusedSharedCount, reusedReceivedCount, requestsSentCount] =
            await Promise.all([
                Item.countDocuments({ owner: userId }),
                Item.countDocuments({ owner: userId, status: "Reused" }),
                Request.countDocuments({ requester: userId, status: "Completed" }),
                Request.countDocuments({ requester: userId }),
            ]);

        return res.json({
            user: formatUser(req.user),
            summary: {
                listedCount,
                reusedSharedCount,
                reusedReceivedCount,
                requestsSentCount,
            },
        });
    } catch (error) {
        console.error("Profile fetch error:", error.message);
        return res.status(500).json({ message: "Could not load profile." });
    }
});

// PUT /api/auth/me — update name and locality (never role or email)
router.put("/me", protect, async (req, res) => {
    try {
        const name = (req.body.name || "").trim();
        const location = (req.body.location || "").trim();

        if (!name || name.length < 2) {
            return res.status(400).json({ message: "Name must be at least 2 characters." });
        }

        const updatedUser = await User.findByIdAndUpdate(
            req.user._id,
            { $set: { name, location } },
            { returnDocument: "after", runValidators: true }
        ).select("-password");

        return res.json({
            message: "Profile updated successfully.",
            user: formatUser(updatedUser),
        });
    } catch (error) {
        if (error.name === "ValidationError") {
            const firstError = Object.values(error.errors)[0]?.message || "Invalid input.";
            return res.status(400).json({ message: firstError });
        }
        console.error("Profile update error:", error.message);
        return res.status(500).json({ message: "Could not update profile." });
    }
});

module.exports = router;
