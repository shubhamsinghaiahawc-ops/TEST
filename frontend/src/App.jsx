import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./contexts/AuthContext";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import DashboardPage from "./pages/DashboardPage";
import MeetingRoom from "./pages/MeetingRoom";
import JoinPage from "./pages/JoinPage";

// This wrapper is for pages that ONLY a logged-in user can see, like the dashboard.
function ProtectedRoute({ children }) {
  const { token } = useAuth();
  return token ? children : <Navigate to="/login" />;
}

function App() {
  return (
    <div className="bg-gray-900 text-white min-h-screen">
      <Routes>
        {/* Public Routes that anyone can access */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* This is the route for the "Share" link, which also works in incognito */}
        <Route path="/join/:meetingId" element={<JoinPage />} />

        {/* --- UPDATED ROUTE --- */}
        {/* This route is now also public because the token in the URL authenticates the user. */}
        {/* It no longer needs to be wrapped in <ProtectedRoute>. */}
        <Route path="/room/:meetingId/:token" element={<MeetingRoom />} />

        {/* Protected Routes */}
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          }
        />
      </Routes>
    </div>
  );
}

export default App;
