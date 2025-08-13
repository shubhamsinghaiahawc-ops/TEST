// token-server/index.js
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { AccessToken } from "livekit-server-sdk";

dotenv.config();
const app = express();
app.use(cors());
app.use(express.json());

const API_KEY = process.env.LIVEKIT_API_KEY;
const API_SECRET = process.env.LIVEKIT_API_SECRET;

// POST /token { identity, room, isAdmin }
app.post("/token", async (req, res) => {
  const {
    identity = `user-${Math.random().toString(36).slice(2, 8)}`,
    room = "poc-room",
  } = req.body;

  try {
    const at = new AccessToken(API_KEY, API_SECRET, { identity });
    at.addGrant({ roomJoin: true, room });
    const token = await at.toJwt();
    res.json({ token, room });
  } catch (err) {
    console.error("Error creating token:", err);
    res.status(500).json({ error: err?.message || String(err) });
  }
});

app.listen(process.env.PORT || 4000, () =>
  console.log("token server running on", process.env.PORT || 4000)
);
