const mongoose = require("mongoose");

const connectDB = async () => {
    try {
        // Reuse an existing connection
        if (mongoose.connection.readyState === 1) {
            return mongoose.connection;
        }

        // Reuse an ongoing connection attempt
        if (global.mongoConnectionPromise) {
            await global.mongoConnectionPromise;
            return mongoose.connection;
        }

        // Create a new connection
        global.mongoConnectionPromise = mongoose.connect(
            process.env.MONGO_URI,
            {
                maxPoolSize: 10,
                serverSelectionTimeoutMS: 10000
            }
        );

        await global.mongoConnectionPromise;

        console.log("MongoDB Connected Successfully!");

        return mongoose.connection;

    } catch (error) {
        global.mongoConnectionPromise = null;

        console.error(
            "MongoDB Connection Failed:",
            error.message
        );

        throw error;
    }
};

module.exports = connectDB;