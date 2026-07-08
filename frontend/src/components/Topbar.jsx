import React from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { useNavigate } from "react-router-dom";
import { FaSun, FaMoon } from "react-icons/fa";

const Topbar = ({ onNewTask }) => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="navbar">
      <div className="navbar-brand">
        <span>TaskFlow</span>
        <span className="role-badge">{user.role}</span>
      </div>

      <div className="navbar-actions">
        <button
          onClick={toggleTheme}
          className="theme-toggle-btn"
          aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
        >
          {theme === "dark" ? <FaSun /> : <FaMoon />}
        </button>
        <button onClick={onNewTask} className="btn btn-primary">+ New task</button>
        <span className="navbar-user">{user.name}</span>
        <button onClick={handleLogout} className="logout-link">Sign out</button>
      </div>
    </div>
  );
};

export default Topbar;
