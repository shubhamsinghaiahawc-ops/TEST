// src/App.jsx
import React, { useMemo, useState } from "react";
import { LiveKitRoom, VideoConference } from "@livekit/components-react";
import axios from "axios";
import "@livekit/components-styles";

export default function App() {
  const [token, setToken] = useState(null);
  const [roomName, setRoomName] = useState("test");
  const [username, setUsername] = useState("");
  const [role, setRole] = useState("student"); // "student" | "main_lecturer"

  const serverUrl = import.meta.env.VITE_LIVEKIT_URL;

  const canAutoEnableAudio = role === "main_lecturer";
  const canAutoEnableVideo = role === "main_lecturer";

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
      console.error(e);
      alert(e?.response?.data?.error || e.message);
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

  return (
    <div className="h-screen bg-gray-900 text-white overflow-hidden">
      {!token ? (
        <div className="h-full flex items-center justify-center">
          <div className="bg-gray-800 p-8 rounded-2xl shadow-xl w-full max-w-sm border border-gray-700">
            <h2 className="text-2xl font-bold text-center mb-6">
              Join Video Call
            </h2>

            <label className="block text-sm mb-1">Room name</label>
            <input
              type="text"
              value={roomName}
              onChange={(e) => setRoomName(e.target.value)}
              placeholder="Enter room name"
              className="w-full p-3 bg-gray-700 border border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none mb-4 text-white placeholder-gray-400"
            />

            <label className="block text-sm mb-1">Your name</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g. Alex"
              className="w-full p-3 bg-gray-700 border border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none mb-4 text-white placeholder-gray-400"
            />

            <label className="block text-sm mb-1">Role</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full p-3 bg-gray-700 border border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none mb-6 text-white"
            >
              <option value="student">Student (view-only)</option>
              <option value="main_lecturer">Main lecturer (full access)</option>
            </select>

            <button
              onClick={join}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-lg font-medium transition-colors"
            >
              Join Room
            </button>
          </div>
        </div>
      ) : (
        <LiveKitRoom
          token={token}
          serverUrl={serverUrl}
          connect
          // Avoid permission popups for students:
          audio={canAutoEnableAudio}
          video={canAutoEnableVideo}
          data-lk-theme="default"
          style={{ height: "100%", width: "100%" }}
        >
          {/* VideoConference includes Layout + ControlBar + Chat wired correctly. */}
          <VideoConference />
        </LiveKitRoom>
      )}
    </div>
  );
}
