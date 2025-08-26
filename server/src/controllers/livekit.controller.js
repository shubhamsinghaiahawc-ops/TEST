import { AccessToken, TrackSource } from "livekit-server-sdk";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const API_KEY = process.env.LIVEKIT_API_KEY;
const API_SECRET = process.env.LIVEKIT_API_SECRET;

// This function is now more powerful!
// It decides permissions based on BOTH the user's role and the meeting's type.
const generatePermissions = (userRole, meetingType) => {
  // In a standard meeting, everyone can publish video and audio
  if (meetingType === "STANDARD") {
    return {
      roomJoin: true,
      canSubscribe: true,
      canPublish: true,
      canPublishData: true,
      canPublishSources: [TrackSource.CAMERA, TrackSource.MICROPHONE],
    };
  }

  // In a lecture meeting, permissions are based on role
  if (meetingType === "LECTURE") {
    switch (userRole) {
      case "main_lecturer":
        return {
          roomJoin: true,
          canSubscribe: true,
          canPublish: true,
          canPublishData: true,
          canPublishSources: [
            TrackSource.CAMERA,
            TrackSource.MICROPHONE,
            TrackSource.SCREEN_SHARE,
          ],
        };
      case "student":
      default:
        return {
          roomJoin: true,
          canSubscribe: true,
          canPublish: false,
          canPublishData: true, // For chat
        };
    }
  }

  // Default to view-only if type is unknown
  return { roomJoin: true, canSubscribe: true, canPublish: false };
};

export const generateToken = async (req, res) => {
  const user = req.user;
  // IMPORTANT: The client now sends a meetingId, not a room name
  const { meetingId } = req.body;

  if (!meetingId) {
    return res.status(400).json({ error: "Meeting ID is required." });
  }

  try {
    // 1. Find the meeting in the database
    const meeting = await prisma.meeting.findUnique({
      where: { id: meetingId },
    });

    if (!meeting) {
      return res.status(404).json({ error: "Meeting not found." });
    }

    // 2. Generate permissions dynamically based on meeting type
    const videoGrant = {
      room: meeting.id, // Use the unique meeting ID as the LiveKit room name
      roomJoin: true,
      ...generatePermissions(user.role, meeting.type),
    };

    // 3. Create the access token with the dynamic grant
    const at = new AccessToken(API_KEY, API_SECRET, {
      identity: user.id,
      name: user.name,
      metadata: JSON.stringify({ role: user.role }),
    });

    at.addGrant(videoGrant);
    const token = await at.toJwt();

    res.json({ token });
  } catch (err) {
    console.error("Error creating token:", err);
    res.status(500).json({ error: err?.message || "Server error" });
  }
};
