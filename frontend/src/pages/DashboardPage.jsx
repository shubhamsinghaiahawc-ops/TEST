import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import api from "../api";

export default function DashboardPage() {
  const { user, logout, token } = useAuth();
  const navigate = useNavigate();

  // State for the user selection feature
  const [allUsers, setAllUsers] = useState([]);
  const [selectedUserIds, setSelectedUserIds] = useState([]);

  // State for the meeting creation form
  const [meetingName, setMeetingName] = useState("");
  const [meetingType, setMeetingType] = useState("MAIN_LECTURE"); // <-- UPDATED DEFAULT
  const [error, setError] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  // State for the list of meetings
  const [meetings, setMeetings] = useState([]);
  const [isLoading, setIsLoading] = useState(true); // Single loading state
  const [copiedLink, setCopiedLink] = useState(null);

  // Fetch all necessary data when the component loads
  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        const [meetingsResponse, usersResponse] = await Promise.all([
          api.get("/meetings"),
          api.get("/users"), // Fetches all users with the "student" role
        ]);
        setMeetings(meetingsResponse.data);
        setAllUsers(usersResponse.data);
      } catch (err) {
        console.error("Failed to fetch dashboard data", err);
        // UPDATED: Provide a more detailed error message from the server if available
        const message =
          err.response?.data?.error ||
          "Could not load dashboard data. Please try again later.";
        setError(
          message + " (This is a server error. Check your backend console.)"
        );
      } finally {
        setIsLoading(false);
      }
    };
    if (user) {
      fetchData();
    }
  }, [user]);

  // Handler for user selection checkboxes
  const handleUserSelection = (userId) => {
    setSelectedUserIds((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId]
    );
  };

  const handleCreateMeeting = async (e) => {
    e.preventDefault();
    if (selectedUserIds.length === 0) {
      setError("Please select at least one student to allow in the meeting.");
      return;
    }
    setIsCreating(true);
    setError("");
    try {
      const response = await api.post("/meetings", {
        name: meetingName,
        type: meetingType,
        allowedUserIds: selectedUserIds,
      });
      // Navigate to the room with the auth token in the URL for incognito access
      navigate(`/room/${response.data.id}/${token}`);
    } catch (err) {
      setError("Failed to create meeting.");
      console.error(err);
    } finally {
      setIsCreating(false);
    }
  };

  const handleShareMeeting = (meetingId) => {
    const joinUrl = `${window.location.origin}/join/${meetingId}?token=${token}`;
    navigator.clipboard.writeText(joinUrl);
    setCopiedLink(meetingId);
    setTimeout(() => setCopiedLink(null), 2500);
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      <header className="bg-gray-800 shadow-md">
        <div className="max-w-7xl mx-auto py-4 px-4 sm:px-6 lg:px-8 flex justify-between items-center">
          <h1 className="text-xl font-bold">HAWC Meet</h1>
          <div className="flex items-center space-x-4">
            <span className="text-gray-300">
              Welcome, {user?.name || "User"}!
            </span>
            <button
              onClick={logout}
              className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-800 focus:ring-red-500"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="md:col-span-1">
          {user?.roles?.some((r) => r.name === "main_lecturer") && (
            <div className="w-full p-8 space-y-8 bg-gray-800 rounded-lg shadow-lg">
              <h2 className="text-2xl font-bold text-center text-white">
                Create Meeting
              </h2>
              <form className="space-y-6" onSubmit={handleCreateMeeting}>
                <div>
                  <label
                    htmlFor="meeting-name"
                    className="block mb-2 text-sm font-medium text-gray-300"
                  >
                    Meeting Name
                  </label>
                  <input
                    id="meeting-name"
                    value={meetingName}
                    onChange={(e) => setMeetingName(e.target.value)}
                    required
                    className="w-full px-4 py-2 text-white bg-gray-700 border border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label
                    htmlFor="meeting-type"
                    className="block mb-2 text-sm font-medium text-gray-300"
                  >
                    Meeting Type
                  </label>
                  <select
                    id="meeting-type"
                    value={meetingType}
                    onChange={(e) => setMeetingType(e.target.value)}
                    className="w-full px-4 py-2 text-white bg-gray-700 border border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {/* --- UPDATED OPTIONS --- */}
                    <option value="MAIN_LECTURE">Main Lecture</option>
                    <option value="DOUBT_LECTURE">Doubt Lecture</option>
                  </select>
                </div>
                <div>
                  <label className="block mb-2 text-sm font-medium text-gray-300">
                    Allow Access To Students:
                  </label>
                  <div className="max-h-48 overflow-y-auto space-y-2 rounded-md border border-gray-600 p-3 bg-gray-700">
                    {!isLoading && allUsers.length > 0 ? (
                      allUsers.map((u) => (
                        <div key={u.id} className="flex items-center">
                          <input
                            type="checkbox"
                            id={`user-${u.id}`}
                            checked={selectedUserIds.includes(u.id)}
                            onChange={() => handleUserSelection(u.id)}
                            className="h-4 w-4 rounded border-gray-500 bg-gray-600 text-blue-600 focus:ring-blue-500"
                          />
                          <label
                            htmlFor={`user-${u.id}`}
                            className="ml-3 text-sm text-gray-200"
                          >
                            {u.name} ({u.email})
                          </label>
                        </div>
                      ))
                    ) : (
                      <p className="text-sm text-gray-400">
                        {isLoading
                          ? "Loading students..."
                          : "No students found."}
                      </p>
                    )}
                  </div>
                </div>
                {error && (
                  <p className="text-red-500 text-sm text-center">{error}</p>
                )}
                <button
                  type="submit"
                  disabled={isCreating || !meetingName}
                  className="w-full px-4 py-2 font-bold text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50"
                >
                  {isCreating ? "Creating..." : "Create & Join"}
                </button>
              </form>
            </div>
          )}
        </div>

        <div className="md:col-span-2">
          <div className="bg-gray-800 rounded-lg shadow-lg p-6 flex flex-col max-h-[80vh]">
            <h2 className="text-2xl font-bold mb-4">Available Meetings</h2>
            {isLoading ? (
              <p>Loading meetings...</p>
            ) : (
              <ul className="space-y-4 overflow-y-auto pr-2">
                {meetings.length > 0 ? (
                  meetings.map((meeting) => (
                    <li
                      key={meeting.id}
                      className="flex justify-between items-center bg-gray-700 p-4 rounded-md"
                    >
                      <div>
                        <p className="font-semibold">{meeting.name}</p>
                        <p className="text-sm text-gray-400 capitalize">
                          {meeting.type.toLowerCase().replace("_", " ")}
                        </p>
                      </div>
                      <div className="flex items-center space-x-2">
                        {user?.roles?.some(
                          (r) => r.name === "main_lecturer"
                        ) && (
                          <button
                            onClick={() => handleShareMeeting(meeting.id)}
                            className="px-3 py-2 text-sm font-medium text-white bg-green-600 rounded-md hover:bg-green-700"
                          >
                            {copiedLink === meeting.id ? "Copied!" : "Share"}
                          </button>
                        )}
                        <button
                          onClick={() =>
                            navigate(`/room/${meeting.id}/${token}`)
                          }
                          className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
                        >
                          Join
                        </button>
                      </div>
                    </li>
                  ))
                ) : (
                  <p className="text-gray-400">
                    No meetings available for you.
                  </p>
                )}
              </ul>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
