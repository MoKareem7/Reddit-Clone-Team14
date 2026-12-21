import { Router } from "express";
import * as controller from "./communities.controller.js";
import { requireAuth } from "../../shared/middleware/requireAuth.js";
import { optionalAuth } from "../../shared/middleware/optionalAuth.js";

const router = Router();

router.get("/", optionalAuth, controller.getCommunities);
router.post("/", requireAuth, controller.createCommunity);
router.get("/discover", optionalAuth, controller.discover);
router.get("/:id", optionalAuth, controller.getCommunityById);
router.patch("/:id/images", requireAuth, controller.updateImages);
router.post("/:id/join", requireAuth, controller.joinCommunity);
router.delete("/:id/join", requireAuth, controller.leaveCommunity);

export default router;
