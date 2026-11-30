import express from "express";
import cors from "cors";
import feedRoutes from "./modules/feed/feed.routes.js";

const app = express();

app.use(cors({
    origin: process.env.CLIENT_URL,
    credentials: true
}));

app.use(express.json());

app.get("/api/health", (req, res) => {
    res.json({
        message: "Reddit backend is working!"
    });
});

app.use("/api", feedRoutes);

// temporary error handler for feed routes

// Temporary feed error handler
app.use(
    ["/api/feed","/api/communities/:id/posts","/api/users/:id/posts"],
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

        console.error(error);

        return res.status(500).json({
            error: {
                code: "INTERNAL_ERROR",
                message: "Something went wrong"
            }
        });
    }
);


export default app;