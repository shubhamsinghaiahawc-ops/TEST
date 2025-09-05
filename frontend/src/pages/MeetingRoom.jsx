import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { LiveKitRoom, VideoConference } from "@livekit/components-react";
import "@livekit/components-styles";
import axios from "axios"; // Using axios directly for a specific request structure

export default function MeetingRoom() {
  // --- 1. Get both meetingId and the user's auth token from the URL ---
  const { meetingId, token: authToken } = useParams();

  const [lkToken, setLkToken] = useState("");
  const [error, setError] = useState("");
  const serverUrl = import.meta.env.VITE_LIVEKIT_URL;

  useEffect(() => {
    if (!authToken) {
      setError("No authentication token provided in the URL.");
      return;
    }

    const fetchToken = async () => {
      try {
        // --- 2. Make an API call using the token from the URL for authorization ---
        // We use the standard '/livekit/token' endpoint, but we pass the
        // auth token from the URL in the 'Authorization' header.
        const response = await axios.post(
          `http://localhost:4000/api/livekit/token`, // Replace with your actual API base URL if different
          { meetingId: meetingId },
          { headers: { Authorization: `Bearer ${authToken}` } }
        );
        setLkToken(response.data.token);
      } catch (err) {
        console.error("Failed to fetch LiveKit token", err);
        setError(
          "Could not join the room. The link may be invalid or expired."
        );
      }
    };

    fetchToken();
  }, [meetingId, authToken]);

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-gray-900 text-white">
        <h2 className="text-2xl font-bold mb-4 text-red-500">Error</h2>
        <p>{error}</p>
      </div>
    );
  }

  if (lkToken === "") {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-900 text-white">
        <div>Loading and joining room...</div>
      </div>
    );
  }

  return (
    <div data-lk-theme="default" style={{ height: "100vh" }}>
      <LiveKitRoom
        video={true}
        audio={true}
        token={lkToken}
        serverUrl={serverUrl}
        onDisconnected={() => {
          // Redirect to login or home after disconnecting
          window.location.href = "/";
        }}
      >
        <VideoConference />
      </LiveKitRoom>
    </div>
  );
}
