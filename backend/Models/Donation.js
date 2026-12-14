const mongoose = require("mongoose");

const donationSchema = new mongoose.Schema(
    {
        donorName: {
            type: String,
            required: true,
            trim: true
        },
        foodName: {
            type: String,
            required: true,
            trim: true
        },
        quantity: {
            type: Number,
            required: true,
            min: 1
        },
        foodType: {
            type: String,
            required: true
        },
        location: {
            type: String,
            required: true,
            trim: true
        },
        expiryTime: {
            type: Date,
            required: true
        },
        status: {
            type: String,
            default: "Available"
        },
        owner: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Donation", donationSchema);