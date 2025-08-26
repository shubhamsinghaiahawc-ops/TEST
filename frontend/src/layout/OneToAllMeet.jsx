// src/App.jsx
import React, { useMemo, useState } from "react";
import axios from "axios";
import {
  LiveKitRoom,
  RoomAudioRenderer,
  VideoTrack,
  useTracks,
  useChat,
  TrackToggle,
  StartAudio,
  useDisconnectButton,
} from "@livekit/components-react";
import { Track } from "livekit-client"; // for Track.Source enums
import "@livekit/components-styles"; // optional but recommended (default theme)

// NOTES:
// - This file assumes your token server is at http://localhost:4000/token (same as you already have).
// - The LiveKit server URL (wss/http host) should be set in VITE_LIVEKIT_URL (import.meta.env.VITE_LIVEKIT_URL).

/* ---------- Stage-only renderer ----------
   - Prefer screen-share track (any participant).
   - Else prefer first camera track.
   - If none, show a centered placeholder.
   - Uses useTracks() + VideoTrack to render the chosen track full-screen.
*/
function StageOnly() {
  // subscribed screen-share tracks (remote participants sharing)
  const screenShares = useTracks([Track.Source.ScreenShare], {
    onlySubscribed: true,
  });
  // subscribed camera tracks
  const cameras = useTracks([Track.Source.Camera], { onlySubscribed: true });

  const primary = useMemo(() => {
    // prefer active screen share, otherwise camera
    return screenShares.length
      ? screenShares[0]
      : cameras.length
      ? cameras[0]
      : null;
  }, [screenShares, cameras]);

  return (
    <div className="relative w-full h-full bg-black">
      {/* Ensure remote audio is routed/played */}
      <RoomAudioRenderer />

      {primary ? (
        // full-screen video render
        <div className="absolute inset-0">
          <VideoTrack
            trackRef={primary}
            className="w-full h-full object-cover"
            style={{ width: "100%", height: "100%" }}
          />
        </div>
      ) : (
        // placeholder when nobody publishes a camera or screen-share
        <div className="absolute inset-0 flex items-center justify-center bg-black">
          <div className="text-center text-gray-400 px-6">
            <h3 className="text-lg font-medium mb-2">
              Waiting for screen share or camera…
            </h3>
            <p className="text-sm">
              When someone turns on video or shares their screen, it will appear
              here.
            </p>
          </div>
        </div>
      )}

      {/* Many browsers require a user gesture before audio plays; expose StartAudio button */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2">
        <StartAudio label="Enable audio" />
      </div>
    </div>
  );
}

/* ---------- CustomChatPanel using useChat (no LayoutContext required) ----------
   - Simple message list + input; it uses the useChat hook (from LiveKit components).
   - Message history isn't persisted by LiveKit (unless you persist it in your backend).
*/
function ChatPanel({ onClose }) {
  const { chatMessages, send, isSending } = useChat();
  const [input, setInput] = useState("");

  async function handleSend() {
    if (!input?.trim()) return;
    try {
      await send(input.trim());
      setInput("");
    } catch (e) {
      console.error("send failed", e);
    }
  }

  return (
    <div className="w-96 max-w-[85vw] h-full bg-gray-900 text-white border-l border-gray-700 flex flex-col">
      <div className="p-3 border-b border-gray-800 flex items-center justify-between">
        <div className="font-semibold">Chat</div>
        <button
          onClick={onClose}
          className="px-2 py-1 rounded hover:bg-gray-800"
        >
          Close
        </button>
      </div>

      <div className="flex-1 overflow-auto p-3 space-y-3">
        {chatMessages.length === 0 ? (
          <div className="text-sm text-gray-400">No messages yet</div>
        ) : (
          chatMessages.map((m) => (
            <div key={m.timestamp} className="text-sm">
              <span className="font-semibold mr-2 text-sm">
                {m.from?.identity ?? "?"}:
              </span>
              <span>{m.message}</span>
            </div>
          ))
        )}
      </div>

      <div className="p-3 border-t border-gray-800">
        <div className="flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleSend();
            }}
            placeholder="Type a message..."
            className="flex-1 p-2 rounded bg-gray-800 border border-gray-700 outline-none text-white"
          />
          <button
            onClick={handleSend}
            disabled={isSending || !input.trim()}
            className="px-3 py-2 rounded bg-blue-600 hover:bg-blue-700 disabled:opacity-50"
          >
            Send
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------- Main App ---------- */
export default function OneToAllMeet() {
  const [token, setToken] = useState(null);

  // Join form state
  const [roomName, setRoomName] = useState("test-room");
  const [username, setUsername] = useState("");
  const [role, setRole] = useState("student"); // student | main_lecturer

  // local UI state
  const [showChat, setShowChat] = useState(false);

  // LiveKit server URL must be provided as env var VITE_LIVEKIT_URL
  const serverUrl = import.meta.env.VITE_LIVEKIT_URL;

  // For students, don't auto-request mic/cam on join (avoid permission popup)
  const autoAudioOnJoin = role === "main_lecturer";
  const autoVideoOnJoin = role === "main_lecturer";

  async function join() {
    try {
      const resp = await axios.post("http://localhost:4000/token", {
        identity: username || undefined,
        name: username || undefined,
        room: roomName,
        role,
      });
      setToken(resp.data.token);
    } catch (e) {
      console.error("token request failed", e);
      alert(e?.response?.data?.error || e.message || "token error");
    }
  }

  if (!serverUrl) {
    return (
      <div className="p-6 text-red-400 text-lg font-semibold bg-red-900/20 rounded-lg w-fit mx-auto mt-10">
        Error: <span className="font-bold">VITE_LIVEKIT_URL</span> is not
        defined. Please check your <code>.env</code> file.
      </div>
    );
  }

  // If not joined, show join form
  if (!token) {
    return (
      <div className="h-screen bg-gray-900 text-white flex items-center justify-center overflow-hidden">
        <div className="bg-gray-800 p-8 rounded-2xl w-full max-w-md border border-gray-700 shadow-lg">
          <h2 className="text-2xl font-bold mb-6 text-center">Join Room</h2>

          <label className="block text-sm mb-1">Room name</label>
          <input
            value={roomName}
            onChange={(e) => setRoomName(e.target.value)}
            placeholder="Room"
            className="w-full p-3 mb-4 bg-gray-700 border border-gray-600 rounded text-white outline-none"
          />

          <label className="block text-sm mb-1">Name</label>
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Your name"
            className="w-full p-3 mb-4 bg-gray-700 border border-gray-600 rounded text-white outline-none"
          />

          <label className="block text-sm mb-1">Role</label>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="w-full p-3 mb-6 bg-gray-700 border border-gray-600 rounded text-white outline-none"
          >
            <option value="student">Student (view-only)</option>
            <option value="main_lecturer">Main lecturer (full access)</option>
          </select>

          <button
            onClick={join}
            className="w-full p-3 bg-blue-600 rounded hover:bg-blue-700 transition"
          >
            Join
          </button>
        </div>
      </div>
    );
  }

  // When token exists, create the LiveKitRoom.
  return (
    <div className="h-screen w-screen bg-black text-white overflow-hidden">
      <LiveKitRoom
        token={token}
        serverUrl={serverUrl}
        connect
        audio={true}
        video={autoVideoOnJoin}
        data-lk-theme="default"
        style={{ height: "100%", width: "100%" }}
      >
        {/* Stage-only renderer (no grid) */}
        <StageOnly />

        {/* Floating controls (bottom center) */}
        <ControlsOverlay role={role} />

        {/* Chat toggle (top-right) and chat panel (right overlay) */}
        <div className="absolute top-4 right-4 z-40 flex items-center gap-2">
          <button
            onClick={() => setShowChat((v) => !v)}
            className="px-3 py-2 rounded bg-gray-800 border border-gray-700 hover:bg-gray-700"
          >
            {showChat ? "Hide Chat" : "Show Chat"}
          </button>
        </div>

        {showChat && (
          <div className="absolute top-0 right-0 h-full z-40">
            <ChatPanel onClose={() => setShowChat(false)} />
          </div>
        )}
      </LiveKitRoom>
    </div>
  );
}

/* ---------- Controls overlay component ---------- */
function ControlsOverlay({ role }) {
  // useDisconnectButton returns buttonProps which disconnects the room
  const { buttonProps } = useDisconnectButton({ stopTracks: true });

  return (
    <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-40">
      <div className="bg-black/60 px-4 py-2 rounded-full flex items-center gap-3 border border-gray-700">
        {role === "main_lecturer" && (
          <>
            {/* TrackToggle uses the user's local tracks (camera/mic/screen) */}
            <TrackToggle source={Track.Source.Microphone} />
            <TrackToggle source={Track.Source.Camera} />
            <TrackToggle source={Track.Source.ScreenShare} />
          </>
        )}

        <button
          {...buttonProps}
          className="px-3 py-2 rounded bg-red-600 hover:bg-red-700 text-white"
        >
          Leave
        </button>
      </div>
    </div>
  );
}
