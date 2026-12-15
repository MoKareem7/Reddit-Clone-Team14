import mongoose from "mongoose";

export async function connectDB() {

    const uri = process.env.MONGODB_URI || process.env.MONGO_URI;

    if (!uri) {
        throw new Error("MONGODB_URI is required");
    }

    await mongoose.connect(uri, {
        dbName: process.env.MONGODB_DB || "reddit_clone"
    });

    console.log("MongoDB connected successfully!");
    console.log("Database:", mongoose.connection.name);
}