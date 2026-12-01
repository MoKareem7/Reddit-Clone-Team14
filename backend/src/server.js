import app from "./app.js";
import dotenv from "dotenv";
import mongoose from "mongoose";

dotenv.config();

await mongoose.connect(process.env.MONGO_URI);

console.log("MongoDB connected");

app.listen(5000, () => {
    console.log("Server running on port 5000");
});