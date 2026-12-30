const jwt = require("jsonwebtoken");
const User = require("../models/User");

// Extract Bearer token from the Authorization header
function extractToken(req) {
    const authHeader = req.headers.authorization || "";
    if (!authHeader.startsWith("Bearer ")) return null;
    return authHeader.slice(7).trim();
}

// Protect routes so only authenticated users can access them
async function protect(req, res, next) {
    try {
        const token = extractToken(req);
        if (!token) {
            return res.status(401).json({ message: "Please log in to continue." });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.id).select("-password");

        if (!user) {
            return res.status(401).json({ message: "Account no longer exists." });
        }

        req.user = user;
        next();
    } catch (error) {
        return res.status(401).json({ message: "Invalid or expired session. Please log in again." });
    }
}

// Attach req.user if a valid token is sent, otherwise continue as guest
async function optionalAuth(req, res, next) {
    try {
        const token = extractToken(req);
        if (token) {
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            const user = await User.findById(decoded.id).select("-password");
            if (user) req.user = user;
        }
    } catch {
        // Ignore invalid token for public endpoints
    }
    next();
}

// Restrict routes to admin users only
function requireAdmin(req, res, next) {
    if (!req.user || req.user.role !== "admin") {
        return res.status(403).json({ message: "Admin access is required." });
    }
    next();
}

module.exports = { protect, optionalAuth, requireAdmin };
