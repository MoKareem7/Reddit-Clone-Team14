import { Router } from "express";
import { optionalAuth } from "../../shared/middleware/optionalAuth.js";
import { search } from "./search.controller.js";

const router = Router();
router.get("/", optionalAuth, search);
export default router;
