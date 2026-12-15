import { registerCommentRoutes } from './modules/comments/comment-route.js'
import { registerVoteRoute } from './modules/votes/vote-route.js'
import { clientOrigin, errors } from './shared/middleware/interactions.js'
import express from "express";
import cors from "cors";

const app = express();

app.use(cors({
    origin: clientOrigin, credentials: true
}));

app.use(express.json());

app.get("/api/health", (req, res) => {
    res.json({
        message: "Reddit backend is working!"
    });
});

registerCommentRoutes(app);
registerVoteRoute(app);
app.use(errors);

export default app;