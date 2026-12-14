const mongoose = require("mongoose");

const bookingSchema = new mongoose.Schema(
    {
        donation: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Donation",
            required: true
        },
        ngo: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        requestedQuantity: {
            type: Number,
            required: true,
            min: 1
        },
        message: {
            type: String,
            trim: true,
            default: ""
        },
        status: {
            type: String,
            enum: ["Pending", "Accepted", "Rejected"],
            default: "Pending"
        }
    },
    { timestamps: true }
);

module.exports = mongoose.model("Booking", bookingSchema);