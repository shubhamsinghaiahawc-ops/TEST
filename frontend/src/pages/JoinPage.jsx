import { useState, useEffect } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { LiveKitRoom, VideoConference } from "@livekit/components-react";
import "@livekit/components-styles";
import api from "../api";

export default function JoinPage() {
  const { meetingId } = useParams();
  const [searchParams] = useSearchParams();
  const [lkToken, setLkToken] = useState("");
  const [error, setError] = useState("");
  const serverUrl = import.meta.env.VITE_LIVEKIT_URL;

  useEffect(() => {
    // This is the user's main authentication JWT from the URL query
    const authToken = searchParams.get("token");

    if (!authToken) {
      setError("Authentication token is missing. This link is invalid.");
      return;
    }

    const fetchLiveKitToken = async () => {
      try {
        // Use the new GET endpoint. Axios constructs the final URL with the query parameter.
        const response = await api.get(`/livekit/join/${meetingId}`, {
          params: { token: authToken },
        });
        setLkToken(response.data.token);
      } catch (err) {
        console.error("Failed to join meeting via link", err);
        setError(
          "Could not join the meeting. The link might be expired or invalid."
        );
      }
    };

    fetchLiveKitToken();
  }, [meetingId, searchParams]);

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-gray-900 text-white">
        <h2 className="text-2xl font-bold mb-4 text-red-500">
          Error Joining Meeting
        </h2>
        <p className="text-gray-300">{error}</p>
      </div>
    );
  }

  if (lkToken === "") {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-900 text-white">
        <div>Authenticating and connecting to the room...</div>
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
          // Optional: redirect or show a message on disconnect
          window.location.href = "/";
        }}
      >
        <VideoConference />
      </LiveKitRoom>
    </div>
  );
}
