
const mongoose = require("mongoose");

const connectDB = async () => {
    try {
        console.log(
            "MongoURI exists:",
            !!process.env.MONGO_URI
        );

        // Fail requests after 10s (default 30s) when the cluster is unreachable
        await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 });

        console.log("MongoDB connected successfully");
        mongoose.connection.on("disconnected", () => console.warn("MongoDB disconnected — retrying…"));
        mongoose.connection.on("reconnected", () => console.log("MongoDB reconnected"));

    } catch (error) {
        console.log(
            "MongoDB connection failed:",
            error.message
        );

        throw error;
    }
};

module.exports = connectDB;
