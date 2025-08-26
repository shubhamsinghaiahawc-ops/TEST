import { createContext, useContext, useState, useEffect } from "react";
import api from "../api";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem("authToken") || null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchUser = async () => {
      if (token) {
        localStorage.setItem("authToken", token);
        try {
          // Use the new /api/auth/me endpoint to get user data
          const response = await api.get("/auth/me");
          setUser(response.data);
        } catch (error) {
          // If token is invalid, log the user out
          console.error("Invalid token, logging out", error);
          logout();
        }
      } else {
        localStorage.removeItem("authToken");
      }
      setLoading(false);
    };

    fetchUser();
  }, [token]);

  // in AuthContext.jsx
  const login = async (email, password) => {
    console.log("1. Attempting API call to /auth/login");
    const response = await api.post("/auth/login", { email, password });

    // THIS IS THE MOST IMPORTANT LOG
    console.log("2. API call successful! Response data:", response.data);

    setUser(response.data.user);
    setToken(response.data.token);
    console.log("3. User and token have been set in the context.");
  };

  const register = async (name, email, password, role) => {
    const response = await api.post("/auth/register", {
      name,
      email,
      password,
      role,
    });
    setToken(response.data.token); // This will trigger the useEffect
    setUser(response.data.user); // Set user immediately for better UX
  };

  const logout = () => {
    setUser(null);
    setToken(null);
  };

  return (
    <AuthContext.Provider
      value={{ user, token, login, register, logout, loading }}
    >
      {!loading && children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  return useContext(AuthContext);
};
