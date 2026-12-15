import express from "express";
import cors from "cors";


// ==================== POST IMPORTS ====================

import cookieParser from "cookie-parser";
import postsRouter from "./modules/posts/posts.routes.js";

import { AppError } from "./shared/utils/AppError.js";
import { errorHandler } from "./shared/middleware/errorHandler.js";


// ==================== FEED IMPORTS ====================

import feedRoutes from "./modules/feed/feed.routes.js";


// ==================== SHARED CONFIGURATION ====================

const app = express();

app.use(cors({
    origin: process.env.CLIENT_URL,
    credentials: true
}));

app.use(express.json());


// ==================== POST MIDDLEWARE ====================

app.use(cookieParser());


// ==================== SHARED HEALTH CHECK ====================

app.get("/api/health", (req, res) => {
    res.json({
        message: "Reddit backend is working!"
    });
});


// ==================== POST ROUTES ====================

app.use("/api/posts", postsRouter);


// ==================== FEED ROUTES ====================

app.use("/api", feedRoutes);


// ==================== FEED ERROR HANDLER ====================

// Temporary feed-specific error handler
app.use(
    ["/api/feed", "/api/communities/:id/posts", "/api/users/:id/posts"],
    (error, req, res, next) => {

        if (res.headersSent) {
            return next(error);
        }

        const status = error.statusCode ?? error.status;

        if (status === 400) {
            return res.status(400).json({
                error: {
                    code: "VALIDATION_ERROR",
                    message: error.message
                }
            });
        }

        if (status === 404) {
            return res.status(404).json({
                error: {
                    code: "NOT_FOUND",
                    message: error.message
                }
            });
        }

        return next(error);
    }
);


// ==================== POST ERROR HANDLING ====================

// Handle nonexistent endpoints
app.use((req, res, next) => {
    next(new AppError(404, "Endpoint not found"));
});


// Global error handler
app.use(errorHandler);


// ==================== SHARED EXPORT ====================

export default app;