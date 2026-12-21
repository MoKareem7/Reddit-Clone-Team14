import { Router } from "express";

import * as controller from "./posts.controller.js";

import { requireAuth } from "../../shared/middleware/requireAuth.js";
import { optionalAuth } from "../../shared/middleware/optionalAuth.js";

import * as aiController from "../ai/ai.controller.js";

import { aiRateLimiter } from "../../shared/middleware/aiRateLimiter.js";

import {
    receiveImage,
    uploadImage,
    imageRateLimiter
} from "../../shared/middleware/imageUpload.js";

const router = Router();

// Post image upload
router.post(
    "/upload-image",
    requireAuth,
    imageRateLimiter,
    receiveImage,
    uploadImage
);

router.post("/", requireAuth, controller.createPost);

router.get("/:id", optionalAuth, controller.getPostById);

router.patch("/:id", requireAuth, controller.updatePost);

router.delete("/:id", requireAuth, controller.deletePost);

router.post("/:id/summarize",requireAuth,aiRateLimiter,aiController.summarizePost);

export default router;