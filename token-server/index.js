// token-server/index.js
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { AccessToken, TrackSource } from "livekit-server-sdk";

dotenv.config();
const app = express();
app.use(cors());
app.use(express.json());

const API_KEY = process.env.LIVEKIT_API_KEY;
const API_SECRET = process.env.LIVEKIT_API_SECRET;

// Map role -> permissions
function grantForRole(role) {
  switch (role) {
    case "main_lecturer":
      return {
        roomJoin: true,
        canSubscribe: true,
        canPublish: true,
        canPublishData: true,
        // limit which sources they can publish (safer than blanket canPublish)
        canPublishSources: [
          TrackSource.CAMERA,
          TrackSource.MICROPHONE,
          TrackSource.SCREEN_SHARE,
          TrackSource.SCREEN_SHARE_AUDIO,
        ],
      };
    case "student":
    default:
      return {
        roomJoin: true,
        canSubscribe: true,
        canPublish: false, // no mic/cam/screen share
        canPublishData: false, // set to true if you want students to send chat
        canPublishSources: [], // redundant with canPublish: false, but explicit
      };
  }
}

// POST /token { identity, name, room, role }
app.post("/token", async (req, res) => {
  const {
    identity = `user-${Math.random().toString(36).slice(2, 8)}`,
    name = identity,
    room = "poc-room",
    role = "student",
  } = req.body;

  try {
    const at = new AccessToken(API_KEY, API_SECRET, {
      identity, // unique per participant
      name, // nicer display name in UI
      metadata: JSON.stringify({ role }), // handy in client
    });

    const videoGrant = {
      room,
      ...grantForRole(role),
    };

    at.addGrant(videoGrant);
    const token = await at.toJwt();

    res.json({ token, room, identity, role });
  } catch (err) {
    console.error("Error creating token:", err);
    res.status(500).json({ error: err?.message || String(err) });
  }
});

app.listen(process.env.PORT || 4000, () =>
  console.log("token server running on", process.env.PORT || 4000)
);
