/**
 * Safe database seeding script for ReUseBridge.
 *
 * Usage:
 *   1. Admin only (reads ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME from .env):
 *        node seed.js
 *   2. Admin + sample campus demo items & two student accounts:
 *        node seed.js --demo
 *
 * Note: Never hardcodes an admin password. Existing accounts are left untouched.
 */
require("dotenv").config();
const mongoose = require("mongoose");
const User = require("./models/User");
const { Item } = require("./models/Item");
const { Request } = require("./models/Request");

const includeDemo = process.argv.includes("--demo");

async function seedAdmin() {
    const adminEmail = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
    const adminPassword = process.env.ADMIN_PASSWORD || "";
    const adminName = (process.env.ADMIN_NAME || "ReUseBridge Admin").trim();

    if (!adminEmail || !adminPassword) {
        console.log(
            "Skipping admin seed: set ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env to create the initial admin."
        );
        return null;
    }

    if (adminPassword.length < 8) {
        throw new Error("ADMIN_PASSWORD must be at least 8 characters long.");
    }

    const existing = await User.findOne({ email: adminEmail });
    if (existing) {
        if (existing.role !== "admin") {
            console.log(`User ${adminEmail} exists with role "${existing.role}". Not modifying role automatically.`);
        } else {
            console.log(`Admin account already exists: ${adminEmail}`);
        }
        return existing;
    }

    const admin = await User.create({
        name: adminName,
        email: adminEmail,
        password: adminPassword,
        location: "ABES Campus",
        role: "admin",
    });

    console.log(`Created admin account: ${admin.email}`);
    return admin;
}

async function seedDemoData() {
    const demoPassword = process.env.DEMO_USER_PASSWORD || "";
    if (!demoPassword) {
        throw new Error(
            "DEMO_USER_PASSWORD is required in backend/.env when running with --demo."
        );
    }

    async function ensureStudent(name, email, location) {
        let user = await User.findOne({ email });
        if (!user) {
            user = await User.create({ name, email, password: demoPassword, location, role: "user" });
            console.log(`Created demo student: ${email}`);
        }
        return user;
    }

    const aarav = await ensureStudent("Aarav Sharma", "aarav.demo@reusebridge.local", "Indirapuram, Ghaziabad");
    const priya = await ensureStudent("Priya Verma", "priya.demo@reusebridge.local", "Raj Nagar Extension");

    const existingItems = await Item.countDocuments();
    if (existingItems > 0) {
        console.log(`Items collection already has ${existingItems} item(s). Skipping demo items.`);
        return;
    }

    const now = new Date();
    const demoItems = [
        {
            title: "Casio fx-991EX Scientific Calculator",
            description: "Works perfectly, no scratches on the display. Used for 2 semesters and no longer needed.",
            category: "Calculators",
            condition: "Like New",
            location: "ABES Campus Block B",
            owner: aarav._id,
            status: "Available",
        },
        {
            title: "Engineering Mathematics Textbook (BS Grewal)",
            description: "43rd edition, clean pages with minimal pencil marks on two chapters. Great for Sem I–III.",
            category: "Books",
            condition: "Good",
            location: "Indirapuram, Ghaziabad",
            owner: priya._id,
            status: "Available",
        },
        {
            title: "LED Adjustable Study Lamp",
            description: "White desk lamp with 3 brightness modes and USB power cable. Ideal for late-night hostel study.",
            category: "Hostel Essentials",
            condition: "Good",
            location: "ABES Hostel 1",
            owner: aarav._id,
            status: "Available",
        },
        {
            title: "Data Structures & Algorithms Notes + Book",
            description: "Printed DSA textbook along with neatly bound handwritten lab notes covering trees and graphs.",
            category: "Books",
            condition: "Good",
            location: "Raj Nagar Extension",
            owner: priya._id,
            status: "Available",
        },
        {
            title: "Arduino Uno Starter Kit",
            description: "Includes board, breadboard, jumper wires, ultrasonic sensor, and LEDs. Tested and working.",
            category: "Electronics",
            condition: "Like New",
            location: "Crossing Republik",
            owner: aarav._id,
            status: "Available",
        },
        {
            title: "College Backpack (Water Resistant)",
            description: "Navy blue 28L laptop backpack with intact zippers and padded straps.",
            category: "Accessories",
            condition: "Good",
            location: "ABES Campus Gate 1",
            owner: priya._id,
            status: "Available",
        },
        {
            title: "Wooden Folding Study Table",
            description: "Compact bed/floor study table with cup holder and tablet slot. Easy to carry.",
            category: "Furniture",
            condition: "Fair",
            location: "Indirapuram, Ghaziabad",
            owner: aarav._id,
            status: "Available",
        },
        {
            title: "White Cotton Lab Coat (Size M)",
            description: "Washed and neatly pressed chemistry/physics lab coat worn only one semester.",
            category: "Clothing",
            condition: "Like New",
            location: "ABES Hostel 2",
            owner: priya._id,
            status: "Reused",
            approvedAt: new Date(now.getTime() - 1000 * 60 * 60 * 24 * 3),
            handedOverAt: new Date(now.getTime() - 1000 * 60 * 60 * 24 * 2),
            receivedAt: new Date(now.getTime() - 1000 * 60 * 60 * 24),
            reusedAt: new Date(now.getTime() - 1000 * 60 * 60 * 24),
        },
    ];

    const created = await Item.insertMany(demoItems);

    // Record the matching completed Request for the single pre-reused demo item
    const reusedItem = created.find((i) => i.status === "Reused");
    if (reusedItem) {
        const doneReq = await Request.create({
            item: reusedItem._id,
            requester: aarav._id,
            owner: priya._id,
            message: "Needed for Thursday chemistry lab, can pick up near Gate 1.",
            status: "Completed",
            respondedAt: reusedItem.approvedAt,
            handedOverAt: reusedItem.handedOverAt,
            receivedAt: reusedItem.receivedAt,
        });
        reusedItem.approvedRequest = doneReq._id;
        await reusedItem.save();
    }

    console.log(`Seeded ${created.length} demo items.`);
}

async function run() {
    if (!process.env.MONGO_URI) {
        throw new Error("MONGO_URI is missing in backend/.env");
    }

    if (includeDemo && !process.env.DEMO_USER_PASSWORD) {
        throw new Error(
            "DEMO_USER_PASSWORD is required in backend/.env when running with --demo. Stopping safely before connecting."
        );
    }

    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to MongoDB for seeding.");

    await seedAdmin();
    if (includeDemo) {
        await seedDemoData();
    }

    await mongoose.disconnect();
    console.log("Seeding finished.");
}

run().catch(async (error) => {
    console.error("Seed error:", error.message.replace(/mongodb(\+srv)?:\/\/\S+/gi, "[REDACTED]"));
    await mongoose.disconnect().catch(() => { });
    process.exit(1);
});
