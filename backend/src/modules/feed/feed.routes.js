
import express from "express";

import {
    getHomeFeedController,
    getCommunityFeedController,
    getUserFeedController
} from "./feed.controller.js";

const router = express.Router();

// Home feed
router.get("/feed", getHomeFeedController);

// Community feed
router.get(
    "/communities/:id/posts",
    getCommunityFeedController
);

// User profile feed
router.get(
    "/users/:id/posts",
    getUserFeedController
);

export default router;
