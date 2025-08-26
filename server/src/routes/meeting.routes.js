import { Router } from "express";
import { createMeeting } from "../controllers/meeting.controller.js";
import { protect } from "../middleware/auth.middleware.js";
import { getAllMeetings } from "../controllers/meeting.controller.js";

const router = Router();

// A protected route to create a new meeting
router.post("/", protect, createMeeting);
router.get("/", protect, getAllMeetings);

export default router;
