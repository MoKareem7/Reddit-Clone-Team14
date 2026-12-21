// ==================== SHARED IMPORTS ====================

import express from "express";
import chatRoutes from "./modules/chat/chat.routes.js";
import cors from "cors";
import cookieParser from "cookie-parser";
import { requireAuth } from "./shared/middleware/requireAuth.js";
import { imageRateLimiter, receiveImage, uploadImage } from "./shared/middleware/imageUpload.js";

import {
    errorHandler,
    notFound
} from "./shared/middleware/errorHandler.js";


// ==================== TEAM 1 - AUTH, USERS & COMMUNITIES ====================

import authRoutes from "./modules/auth/auth.routes.js";
import usersRoutes from "./modules/users/users.routes.js";
import communitiesRoutes from "./modules/communities/communities.routes.js";
import searchRoutes from "./modules/search/search.routes.js";

// ==================== TEAM 2 - POSTS & FEEDS ====================

import postsRouter from "./modules/posts/posts.routes.js";
import feedRoutes from "./modules/feed/feed.routes.js";


// ==================== TEAM 3 - COMMENTS & VOTING ====================

import {
    registerCommentRoutes
} from "./modules/comments/comment-route.js";

import {
    registerVoteRoute
} from "./modules/votes/vote-route.js";

// ==================== For deployment ====================
import { fileURLToPath } from "node:url";

// ==================== SHARED CONFIGURATION ====================

const app = express();

app.use(cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true
}));

app.use(express.json());
app.use(cookieParser());


// ==================== SHARED HEALTH CHECK ====================

if (process.env.NODE_ENV !== "production") {
    app.get("/", (req, res) => {
        res.send("Backend is running!");
    });
}

app.get("/api/health", (req, res) => {
    res.json({
        message: "Reddit backend is working!"
    });
});


// Shared image uploads (posts, avatars and community images).
app.post("/api/images/:kind", requireAuth, imageRateLimiter, receiveImage, uploadImage);


// ==================== TEAM 1 - ROUTES ====================

app.use("/api/auth", authRoutes);
app.use("/api/users", usersRoutes);
app.use("/api/communities", communitiesRoutes);
app.use("/api/search", searchRoutes);
app.use("/api/chat", chatRoutes);

// ==================== TEAM 2 - ROUTES ====================

app.use("/api/posts", postsRouter);
app.use("/api", feedRoutes);


// ==================== TEAM 3 - ROUTES ====================

registerCommentRoutes(app);
registerVoteRoute(app);

// ==================== PRODUCTION FRONTEND ====================

if (process.env.NODE_ENV === "production") {

    const frontendPath = fileURLToPath(
        new URL("../../frontend/dist/", import.meta.url)
    );

    // Unknown API endpoints must return JSON errors
    app.use(["/api", "/socket.io"], notFound);

    // Serve compiled React files
    app.use(express.static(frontendPath));

    // Return 404 for missing frontend assets
    app.use("/assets", notFound);

    // Allow React Router to handle frontend pages
    app.get("/{*path}", (req, res) => {
        res.sendFile("index.html", {
            root: frontendPath
        });
    });
}

// ==================== SHARED ERROR HANDLING ====================

app.use(notFound);
app.use(errorHandler);


// ==================== SHARED EXPORT ====================

export default app;