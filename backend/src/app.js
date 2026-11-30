import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";

import postsRouter from "./modules/posts/posts.routes.js";

import { AppError } from "./shared/utils/AppError.js";
import { errorHandler } from "./shared/middleware/errorHandler.js";

const app = express();


// Global middleware
app.use(cors({
    origin: process.env.CLIENT_URL,
    credentials: true
}));

app.use(express.json());

app.use(cookieParser());


// Health check
app.get("/api/health", (req, res) => {
    res.json({
        message: "Reddit backend is working!"
    });
});


// Feature routes
app.use("/api/posts", postsRouter);


// Handle nonexistent endpoints
app.use((req, res, next) => {
    next(new AppError(404, "Endpoint not found"));
});


// Global error handler
app.use(errorHandler);


export default app;