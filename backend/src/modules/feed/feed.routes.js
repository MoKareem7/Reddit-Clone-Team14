import express from "express";

import {
    getHomeFeedController,
    getCommunityFeedController,
    getUserFeedController
} from "./feed.controller.js";

import {
    optionalAuth
} from "../../shared/middleware/optionalAuth.js";

const router = express.Router();


// ==================== HOME FEED ====================

router.get(
    "/feed",
    optionalAuth,
    getHomeFeedController
);


// ==================== COMMUNITY FEED ====================

router.get(
    "/communities/:id/posts",
    optionalAuth,
    getCommunityFeedController
);


// ==================== USER PROFILE FEED ====================

router.get(
    "/users/:id/posts",
    optionalAuth,
    getUserFeedController
);

export default router;