import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { LiveKitRoom, VideoConference } from "@livekit/components-react";
import "@livekit/components-styles";
import api from "../api";

export default function MeetingRoom() {
  const { meetingId } = useParams();
  const [lkToken, setLkToken] = useState("");
  const serverUrl = import.meta.env.VITE_LIVEKIT_URL;

  useEffect(() => {
    const fetchToken = async () => {
      try {
        const response = await api.post("/livekit/token", {
          meetingId: meetingId,
        });
        setLkToken(response.data.token);
      } catch (error) {
        console.error("Failed to fetch LiveKit token", error);
        // Handle error, maybe navigate away
      }
    };
    fetchToken();
  }, [meetingId]);

  if (lkToken === "") {
    return (
      <div className="flex items-center justify-center h-screen">
        <div>Loading...</div>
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
        onDisconnected={() => console.log("disconnected from room")}
      >
        {/* The magic component that renders the full UI */}
        <VideoConference />
      </LiveKitRoom>
    </div>
  );
}
