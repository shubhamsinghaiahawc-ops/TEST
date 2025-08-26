// src/server.js
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import authRoutes from "./routes/auth.routes.js";
import livekitRoutes from "./routes/livekit.routes.js";
import meetingRoutes from "./routes/meeting.routes.js";

dotenv.config();

const app = express();

app.use(
  cors({
    origin: "http://localhost:5173", // your frontend
    credentials: true,
  })
);

app.use(express.json());

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/livekit", livekitRoutes);
app.use("/api/meetings", meetingRoutes);

const port = process.env.PORT || 4000;
app.listen(port, () => console.log(`✅ Server is running on port ${port}`));
