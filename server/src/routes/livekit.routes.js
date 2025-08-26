// src/routes/livekit.routes.js
import { Router } from "express";
import { generateToken } from "../controllers/livekit.controller.js";
import { protect } from "../middleware/auth.middleware.js";

const router = Router();

// This route is now protected. Only logged-in users can access it.
router.post("/token", protect, generateToken);

export default router;
