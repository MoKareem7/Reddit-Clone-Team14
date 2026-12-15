import { Router } from "express";
import * as controller from "./auth.controller.js";
import { loginLimiter, registerLimiter } from "../../shared/middleware/rateLimit.js";
import { requireAuth } from "../../shared/middleware/requireAuth.js";

const router = Router();

// Public: anyone can register or log in
router.post("/register", registerLimiter, controller.register); // POST /api/auth/register
router.post("/login", loginLimiter, controller.login); // POST /api/auth/login

// Logged-in users only
router.post("/logout", requireAuth, controller.logout); // POST /api/auth/logout

export default router;

