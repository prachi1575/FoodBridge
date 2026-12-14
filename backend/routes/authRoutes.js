const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../Models/User");

const router = express.Router();

const createToken = (user) =>
    jwt.sign(
        { userId: user._id },
        process.env.JWT_SECRET,
        { expiresIn: "1d" }
    );

const publicUser = (user) => ({
    id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    location: user.location,
    role: user.role || "donor"
});

// REGISTER
router.post("/register", async (req, res) => {
    try {
        const { name, email, password, phone, location, role } = req.body;

        if (!name || !email || !password || !phone || !location || !role) {
            return res.status(400).json({
                success: false,
                message: "Please provide all required fields"
            });
        }

        if (!["donor", "ngo"].includes(role)) {
            return res.status(400).json({
                success: false,
                message: "Role must be donor or ngo"
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password must be at least 8 characters"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const existingUser = await User.findOne({
            email: normalizedEmail
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "User already exists with this email"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        const user = await User.create({
            name: name.trim(),
            email: normalizedEmail,
            password: hashedPassword,
            phone: phone.trim(),
            location: location.trim(),
            role
        });

        return res.status(201).json({
            success: true,
            message: "Registration successful",
            user: publicUser(user)
        });
    } catch (error) {
        console.error("Registration error:", error);

        return res.status(500).json({
            success: false,
            message: "Could not register user"
        });
    }
});

// LOGIN
router.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required"
            });
        }

        const user = await User.findOne({
            email: email.trim().toLowerCase()
        });

        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        // Existing accounts without a role are treated as donors.
        if (!user.role) {
            user.role = "donor";
            await user.save();
        }

        return res.status(200).json({
            success: true,
            message: "Login successful",
            token: createToken(user),
            user: publicUser(user)
        });
    } catch (error) {
        console.error("Login error:", error);

        return res.status(500).json({
            success: false,
            message: "Could not log in"
        });
    }
});

module.exports = router;