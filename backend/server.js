const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const http = require("http");
const jwt = require("jsonwebtoken");
const { Server } = require("socket.io");

require("dotenv").config();

const connectDB = require("./config/db");

const Donation = require("./Models/Donation");
const Booking = require("./Models/Booking");
const Message = require("./Models/Message");
const User = require("./Models/User");

const authRoutes = require("./routes/authRoutes");
const authMiddleware = require("./middleware/authMiddleware");
const expireDonations = require("./utils/expiryManager");

const app = express();
const server = http.createServer(app);

const allowedOrigin =
    process.env.FRONTEND_URL || "http://localhost:5173";

app.use(cors({
    origin: allowedOrigin,
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true
}));

app.use(express.json());

// Connect MongoDB before handling API requests
app.use(async (req, res, next) => {
    try {
        await connectDB();
        next();
    } catch (error) {
        console.error("Database connection error:", error.message);

        res.status(500).json({
            success: false,
            message: "Database connection failed"
        });
    }
});
// SOCKET.IO SETUP
const io = new Server(server, {
    cors: {
        origin: allowedOrigin,
        methods: ["GET", "POST"]
    }
});

app.use("/api/auth", authRoutes);

const isValidId = (id) => mongoose.isValidObjectId(id);

const requireRole = (role) => (req, res, next) => {
    if (req.user.role !== role) {
        return res.status(403).json({
            success: false,
            message: `Only ${role}s can perform this action`
        });
    }

    next();
};

// CHECK BOOKING PARTICIPANT
const getBookingForChat = async (bookingId, userId) => {
    if (!mongoose.isValidObjectId(bookingId)) {
        return {
            error: "Invalid booking ID",
            status: 400
        };
    }

    const booking = await Booking.findById(bookingId)
        .populate("donation");

    if (!booking || !booking.donation) {
        return {
            error: "Booking or donation not found",
            status: 404
        };
    }

    const isNgo =
        String(booking.ngo) === String(userId);

    const isDonor =
        String(booking.donation.owner) === String(userId);

    if (!isNgo && !isDonor) {
        return {
            error: "You are not a participant in this booking",
            status: 403
        };
    }

    return { booking };
};

// SOCKET AUTHENTICATION
io.use(async (socket, next) => {
    try {
        await connectDB();

        const token = socket.handshake.auth?.token;

        if (!token) {
            return next(new Error("Authentication token required"));
        }

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        const user = await User.findById(decoded.userId)
            .select("-password");

        if (!user) {
            return next(new Error("User not found"));
        }

        socket.user = user;

        next();

    } catch (error) {
        next(new Error("Invalid or expired token"));
    }
});

// SOCKET CONNECTION
io.on("connection", (socket) => {

    console.log(`User connected: ${socket.user.name}`);

    // JOIN BOOKING CHAT ROOM
    socket.on("joinBooking", async (bookingId, callback) => {
        try {
            const result = await getBookingForChat(
                bookingId,
                socket.user._id
            );

            if (result.error) {
                if (typeof callback === "function") {
                    callback({
                        success: false,
                        message: result.error
                    });
                }
                return;
            }

            const room = `booking:${bookingId}`;

            await socket.join(room);

            if (typeof callback === "function") {
                callback({
                    success: true,
                    message: "Joined booking chat"
                });
            }

            console.log(
                `${socket.user.name} joined ${room}`
            );

        } catch (error) {
            if (typeof callback === "function") {
                callback({
                    success: false,
                    message: "Could not join chat"
                });
            }
        }
    });

    // SEND REAL-TIME MESSAGE
    socket.on("sendMessage", async (data, callback) => {
        try {
            const { bookingId, text } = data || {};

            const trimmedText = String(text || "").trim();

            if (!bookingId || !isValidId(bookingId)) {
                if (typeof callback === "function") {
                    callback({
                        success: false,
                        message: "Invalid booking ID"
                    });
                }
                return;
            }

            if (!trimmedText) {
                if (typeof callback === "function") {
                    callback({
                        success: false,
                        message: "Message cannot be empty"
                    });
                }
                return;
            }

            if (trimmedText.length > 2000) {
                if (typeof callback === "function") {
                    callback({
                        success: false,
                        message: "Message cannot exceed 2000 characters"
                    });
                }
                return;
            }

            const result = await getBookingForChat(
                bookingId,
                socket.user._id
            );

            if (result.error) {
                if (typeof callback === "function") {
                    callback({
                        success: false,
                        message: result.error
                    });
                }
                return;
            }

            const room = `booking:${bookingId}`;

            if (!socket.rooms.has(room)) {
                if (typeof callback === "function") {
                    callback({
                        success: false,
                        message: "Join the booking chat first"
                    });
                }
                return;
            }

            const message = await Message.create({
                booking: bookingId,
                sender: socket.user._id,
                text: trimmedText
            });

            const populatedMessage = await message.populate(
                "sender",
                "name role"
            );

            io.to(room).emit(
                "newMessage",
                populatedMessage
            );

            if (typeof callback === "function") {
                callback({
                    success: true,
                    message: "Message sent"
                });
            }

        } catch (error) {
            console.error("Socket message error:", error);

            if (typeof callback === "function") {
                callback({
                    success: false,
                    message: "Could not send message"
                });
            }
        }
    });

    socket.on("disconnect", () => {
        console.log(`User disconnected: ${socket.user.name}`);
    });
});


// TEST
app.get("/api/test", (req, res) => {
    res.json({
        success: true,
        message: "FoodBridge API is working!"
    });
});
// ==========================================
// CREATE DONATION — DONOR ONLY
// ==========================================

app.post(
    "/api/donate",
    authMiddleware,
    requireRole("donor"),
    async (req, res) => {
        try {
            const {
                donorName,
                foodName,
                quantity,
                foodType,
                location,
                expiryTime
            } = req.body;

            const parsedExpiry = new Date(expiryTime);

            // Validate expiry date.
            if (
                !expiryTime ||
                Number.isNaN(parsedExpiry.getTime()) ||
                parsedExpiry <= new Date()
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Please provide a valid future expiry date and time."
                });
            }

            const donation = await Donation.create({
                donorName,
                foodName,
                quantity,
                foodType,
                location,
                expiryTime: parsedExpiry,
                status: "Available",
                owner: req.user._id
            });

            res.status(201).json({
                success: true,
                message: "Donation created successfully",
                data: donation
            });

        } catch (error) {
            res.status(400).json({
                success: false,
                message: error.message
            });
        }
    }
);


// ==========================================
// GET DONATIONS
// ==========================================

app.get("/api/donations", async (req, res) => {
    try {
        // Update expired donations before fetching.
        await expireDonations();

        const {
            location,
            foodName,
            foodType
        } = req.query;

        const filter = {
            status: { $ne: "Expired" },
            expiryTime: { $gt: new Date() }
        };

        if (location) {
            filter.location = {
                $regex: location,
                $options: "i"
            };
        }

        if (foodName) {
            filter.foodName = {
                $regex: foodName,
                $options: "i"
            };
        }

        if (foodType) {
            filter.foodType = {
                $regex: foodType,
                $options: "i"
            };
        }

        const donations = await Donation.find(filter)
            .sort({ createdAt: -1 });

        res.json({
            success: true,
            count: donations.length,
            data: donations
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});


// ==========================================
// UPDATE DONATION — OWNER ONLY
// ==========================================

app.put(
    "/api/donations/:id",
    authMiddleware,
    requireRole("donor"),
    async (req, res) => {
        try {
            if (!isValidId(req.params.id)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid donation ID"
                });
            }

            const allowedFields = [
                "donorName",
                "foodName",
                "quantity",
                "foodType",
                "location",
                "expiryTime"
            ];

            const updates = {};

            for (const field of allowedFields) {
                if (req.body[field] !== undefined) {
                    updates[field] = req.body[field];
                }
            }

            if (Object.keys(updates).length === 0) {
                return res.status(400).json({
                    success: false,
                    message: "No editable donation fields were provided"
                });
            }

            // Validate updated expiry date.
            if (updates.expiryTime !== undefined) {
                const parsedExpiry = new Date(updates.expiryTime);

                if (
                    !updates.expiryTime ||
                    Number.isNaN(parsedExpiry.getTime()) ||
                    parsedExpiry <= new Date()
                ) {
                    return res.status(400).json({
                        success: false,
                        message: "Expiry date must be in the future."
                    });
                }

                updates.expiryTime = parsedExpiry;
            }

            const updatedDonation = await Donation.findOneAndUpdate(
                {
                    _id: req.params.id,
                    owner: req.user._id,
                    status: { $ne: "Expired" }
                },
                {
                    $set: updates
                },
                {
                    new: true,
                    runValidators: true
                }
            );

            if (!updatedDonation) {
                return res.status(404).json({
                    success: false,
                    message: "Donation not found or cannot be edited."
                });
            }

            res.json({
                success: true,
                message: "Donation updated successfully",
                data: updatedDonation
            });

        } catch (error) {
            res.status(400).json({
                success: false,
                message: error.message
            });
        }
    }
);


// ==========================================
// DELETE DONATION — OWNER ONLY
// ==========================================

app.delete(
    "/api/donations/:id",
    authMiddleware,
    requireRole("donor"),
    async (req, res) => {
        try {
            if (!isValidId(req.params.id)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid donation ID"
                });
            }

            const deletedDonation = await Donation.findOneAndDelete({
                _id: req.params.id,
                owner: req.user._id
            });

            if (!deletedDonation) {
                return res.status(404).json({
                    success: false,
                    message: "Donation not found or you are not allowed to delete it."
                });
            }

            res.json({
                success: true,
                message: "Donation deleted successfully"
            });

        } catch (error) {
            res.status(500).json({
                success: false,
                message: error.message
            });
        }
    }
);


// ==========================================
// CREATE BOOKING — NGO ONLY
// ==========================================

app.post(
    "/api/bookings",
    authMiddleware,
    requireRole("ngo"),
    async (req, res) => {
        try {
            const {
                donationId,
                requestedQuantity,
                message
            } = req.body;

            if (!isValidId(donationId)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid donation ID"
                });
            }

            const donation = await Donation.findById(donationId);

            if (!donation) {
                return res.status(404).json({
                    success: false,
                    message: "Donation not found"
                });
            }

            // Check expiry directly before booking.
            if (new Date(donation.expiryTime) <= new Date()) {
                donation.status = "Expired";
                await donation.save();

                return res.status(409).json({
                    success: false,
                    message: "This food donation has expired."
                });
            }

            if (donation.status !== "Available") {
                return res.status(409).json({
                    success: false,
                    message: "This donation is no longer available."
                });
            }

            const quantity = Number(requestedQuantity);

            if (
                !Number.isFinite(quantity) ||
                quantity < 1 ||
                quantity > donation.quantity
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Requested quantity must be between 1 and the available quantity."
                });
            }

            const existingBooking = await Booking.findOne({
                donation: donationId,
                ngo: req.user._id,
                status: "Pending"
            });

            if (existingBooking) {
                return res.status(409).json({
                    success: false,
                    message: "You already have a pending request for this donation."
                });
            }

            const booking = await Booking.create({
                donation: donationId,
                ngo: req.user._id,
                requestedQuantity: quantity,
                message: message || ""
            });

            res.status(201).json({
                success: true,
                message: "Booking request sent to the donor.",
                data: booking
            });

        } catch (error) {
            res.status(400).json({
                success: false,
                message: error.message
            });
        }
    }
);


// ==========================================
// NGO: VIEW MY BOOKINGS
// ==========================================

app.get(
    "/api/bookings/my",
    authMiddleware,
    requireRole("ngo"),
    async (req, res) => {
        try {
            const bookings = await Booking.find({
                ngo: req.user._id
            })
                .populate("donation")
                .sort({ createdAt: -1 });

            res.json({
                success: true,
                data: bookings
            });

        } catch (error) {
            res.status(500).json({
                success: false,
                message: error.message
            });
        }
    }
);
// ==========================================
// DONOR: VIEW REQUESTS FOR MY DONATIONS
// ==========================================

app.get(
    "/api/bookings/requests",
    authMiddleware,
    requireRole("donor"),
    async (req, res) => {
        try {
            const myDonations = await Donation.find({
                owner: req.user._id
            }).select("_id");

            const donationIds = myDonations.map(
                (donation) => donation._id
            );

            const bookings = await Booking.find({
                donation: { $in: donationIds }
            })
                .populate("donation")
                .populate("ngo", "name email phone location")
                .sort({ createdAt: -1 });

            res.json({
                success: true,
                data: bookings
            });

        } catch (error) {
            res.status(500).json({
                success: false,
                message: error.message
            });
        }
    }
);


// ==========================================
// DONOR: ACCEPT OR REJECT BOOKING
// ==========================================

app.put(
    "/api/bookings/:id/respond",
    authMiddleware,
    requireRole("donor"),
    async (req, res) => {
        try {
            const { action } = req.body;

            if (!isValidId(req.params.id)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid booking ID"
                });
            }

            if (!["accept", "reject"].includes(action)) {
                return res.status(400).json({
                    success: false,
                    message: "Action must be accept or reject"
                });
            }

            const booking = await Booking.findById(req.params.id)
                .populate("donation");

            if (!booking || !booking.donation) {
                return res.status(404).json({
                    success: false,
                    message: "Booking or donation not found"
                });
            }

            if (
                String(booking.donation.owner) !==
                String(req.user._id)
            ) {
                return res.status(403).json({
                    success: false,
                    message: "You do not own this donation"
                });
            }

            if (booking.status !== "Pending") {
                return res.status(409).json({
                    success: false,
                    message: "This booking has already been answered"
                });
            }

            if (action === "reject") {
                booking.status = "Rejected";
                await booking.save();

                return res.json({
                    success: true,
                    message: "Booking rejected",
                    data: booking
                });
            }

            // Check expiry before accepting.
            if (
                new Date(booking.donation.expiryTime) <= new Date()
            ) {
                booking.donation.status = "Expired";
                await booking.donation.save();

                return res.status(409).json({
                    success: false,
                    message: "This donation has expired"
                });
            }

            // Atomically reserve the donation only if still available.
            const reservedDonation = await Donation.findOneAndUpdate(
                {
                    _id: booking.donation._id,
                    owner: req.user._id,
                    status: "Available",
                    expiryTime: { $gt: new Date() }
                },
                {
                    $set: { status: "Reserved" }
                },
                {
                    new: true
                }
            );

            if (!reservedDonation) {
                return res.status(409).json({
                    success: false,
                    message: "This donation is no longer available"
                });
            }

            booking.status = "Accepted";
            await booking.save();

            // Reject other pending requests for the same donation.
            await Booking.updateMany(
                {
                    donation: booking.donation._id,
                    _id: { $ne: booking._id },
                    status: "Pending"
                },
                {
                    $set: { status: "Rejected" }
                }
            );

            res.json({
                success: true,
                message: "Booking accepted. Donation reserved.",
                data: booking
            });

        } catch (error) {
            res.status(500).json({
                success: false,
                message: error.message
            });
        }
    }
);


// ==========================================
// GET CHAT MESSAGES
// ==========================================

app.get(
    "/api/bookings/:bookingId/messages",
    authMiddleware,
    async (req, res) => {
        try {
            const result = await getBookingForChat(
                req.params.bookingId,
                req.user._id
            );

            if (result.error) {
                return res.status(result.status).json({
                    success: false,
                    message: result.error
                });
            }

            const messages = await Message.find({
                booking: req.params.bookingId
            })
                .populate("sender", "name role")
                .sort({ createdAt: 1 });

            res.json({
                success: true,
                data: messages
            });

        } catch (error) {
            res.status(500).json({
                success: false,
                message: error.message
            });
        }
    }
);


// ==========================================
// SEND CHAT MESSAGE
// ==========================================

app.post(
    "/api/bookings/:bookingId/messages",
    authMiddleware,
    async (req, res) => {
        try {
            const result = await getBookingForChat(
                req.params.bookingId,
                req.user._id
            );

            if (result.error) {
                return res.status(result.status).json({
                    success: false,
                    message: result.error
                });
            }

            const text = String(req.body.text || "").trim();

            if (!text) {
                return res.status(400).json({
                    success: false,
                    message: "Message cannot be empty"
                });
            }

            if (text.length > 2000) {
                return res.status(400).json({
                    success: false,
                    message: "Message cannot exceed 2000 characters"
                });
            }

            const message = await Message.create({
                booking: req.params.bookingId,
                sender: req.user._id,
                text
            });

            const populatedMessage = await message.populate(
                "sender",
                "name role"
            );

            res.status(201).json({
                success: true,
                data: populatedMessage
            });

        } catch (error) {
            res.status(500).json({
                success: false,
                message: error.message
            });
        }
    }
);


// ==========================================
// SERVER STARTUP
// ==========================================

// VERCEL EXPORT
const PORT = process.env.PORT || 5000;

const startServer = async () => {
    try {
        await connectDB();

        await expireDonations();

        server.listen(PORT, "0.0.0.0", () => {
            console.log(`FoodBridge server running on port ${PORT}`);
            console.log("Socket.IO server is ready");
        });

    } catch (error) {
        console.error("Server startup failed:", error.message);
        process.exit(1);
    }
};

startServer();