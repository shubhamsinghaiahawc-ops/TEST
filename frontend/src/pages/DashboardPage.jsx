import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import api from "../api";

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  // State for the meeting creation form
  const [meetingName, setMeetingName] = useState("");
  const [meetingType, setMeetingType] = useState("LECTURE");
  const [error, setError] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  // State for the list of meetings
  const [meetings, setMeetings] = useState([]);
  const [isLoadingMeetings, setIsLoadingMeetings] = useState(true);

  // Fetch meetings when the component loads
  useEffect(() => {
    const fetchMeetings = async () => {
      console.log("User info:", user);
      try {
        const response = await api.get("/meetings");
        setMeetings(response.data);
      } catch (err) {
        console.error("Failed to fetch meetings", err);
        setError("Could not load meetings.");
      } finally {
        setIsLoadingMeetings(false);
      }
    };
    fetchMeetings();
  }, []);

  const handleCreateMeeting = async (e) => {
    e.preventDefault();
    setIsCreating(true);
    setError("");
    try {
      const response = await api.post("/meetings", {
        name: meetingName,
        type: meetingType,
      });
      // After creating, refetch the meetings to update the list
      const updatedMeetings = await api.get("/meetings");
      setMeetings(updatedMeetings.data);
      // Then navigate
      navigate(`/room/${response.data.id}`);
    } catch (err) {
      setError("Failed to create meeting.");
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      {/* Header */}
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

      {/* Main Content */}
      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Left Column: Create Meeting (Lecturers only) */}
        <div className="md:col-span-1">
          {user?.roles[0].name === "main_lecturer" && (
            <div className="w-full p-8 space-y-8 bg-gray-800 rounded-lg shadow-lg">
              <h2 className="text-2xl font-bold text-center text-white">
                Create Meeting
              </h2>
              <form className="space-y-6" onSubmit={handleCreateMeeting}>
                {/* --- UPDATED FORM SECTION --- */}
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
                    placeholder="e.g., Weekly Sync"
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
                    <option value="LECTURE">Lecture</option>
                    <option value="STANDARD">Standard</option>
                  </select>
                </div>
                {error && <p className="text-red-500 text-sm">{error}</p>}
                <button
                  type="submit"
                  disabled={isCreating || !meetingName}
                  className="w-full px-4 py-2 font-bold text-white bg-blue-600 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-800 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isCreating ? "Creating..." : "Create & Join"}
                </button>
                {/* --- END OF UPDATED SECTION --- */}
              </form>
            </div>
          )}
        </div>

        {/* Right Column: Available Meetings */}
        <div className="md:col-span-2">
          {/* --- MODIFIED CONTAINER --- */}
          <div className="bg-gray-800 rounded-lg shadow-lg p-6 flex flex-col max-h-[80vh]">
            <h2 className="text-2xl font-bold mb-4">Available Meetings</h2>
            {isLoadingMeetings ? (
              <p>Loading meetings...</p>
            ) : (
              // --- MODIFIED LIST ---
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
                          {meeting.type.toLowerCase()}
                        </p>
                      </div>
                      <button
                        onClick={() =>
                          navigate(`/room/${meeting.id}/${user.id}`)
                        }
                        className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
                      >
                        Join
                      </button>
                    </li>
                  ))
                ) : (
                  <p className="text-gray-400">
                    No meetings have been created yet.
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
