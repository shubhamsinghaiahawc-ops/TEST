// src/pages/Home.jsx
import React from "react";
import { Link } from "react-router-dom";

export default function Home() {
  return (
    <div style={{ textAlign: "center", marginTop: "50px" }}>
      <h1>Welcome to the Simple App 🚀</h1>
      <p>This is the home page (public).</p>
      <Link to="/login">Go to Login</Link>
    </div>
  );
}
