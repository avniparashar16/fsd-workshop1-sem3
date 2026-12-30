const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

// Schema for registered ReUseBridge users (students and admin)
const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, "Name is required"],
            trim: true,
            minlength: [2, "Name must be at least 2 characters"],
            maxlength: [80, "Name cannot exceed 80 characters"],
        },
        email: {
            type: String,
            required: [true, "Email is required"],
            unique: true,
            lowercase: true,
            trim: true,
            match: [/^\S+@\S+\.\S+$/, "Please enter a valid email address"],
        },
        password: {
            type: String,
            required: [true, "Password is required"],
            minlength: [6, "Password must be at least 6 characters"],
            select: false, // Never return password hash by default
        },
        location: {
            type: String,
            trim: true,
            maxlength: [100, "Location cannot exceed 100 characters"],
            default: "",
        },
        role: {
            type: String,
            enum: ["user", "admin"],
            default: "user", // Normal signup always stays "user"
        },
    },
    { timestamps: true }
);

// Hash password before saving whenever it is created or changed
// (Mongoose 9 async pre-save hook: no next() callback needed)
userSchema.pre("save", async function () {
    if (!this.isModified("password")) return;
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
});

// Compare plain password with the stored bcrypt hash
userSchema.methods.comparePassword = async function (plainPassword) {
    return bcrypt.compare(plainPassword, this.password);
};

module.exports = mongoose.model("User", userSchema);
