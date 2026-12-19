import { Router } from "express";
import * as controller from "./chat.controller.js";
import { requireAuth } from "../../shared/middleware/requireAuth.js";

const router = Router();

router.get("/conversations", requireAuth, controller.getConversations);

router.get("/messages/:userId", requireAuth, controller.getMessages);

export default router;