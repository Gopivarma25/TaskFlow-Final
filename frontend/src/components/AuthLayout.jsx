import React from "react";
import { useTheme } from "../context/ThemeContext.jsx";
import { FaSun, FaMoon } from "react-icons/fa";

const AuthLayout = ({ eyebrow, title, subtitle, children }) => {
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="auth-page">
      <div className="auth-box">
        <div className="auth-box-top">
          <div className="auth-logo">TaskFlow</div>
          <button
            onClick={toggleTheme}
            className="theme-toggle-btn"
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          >
            {theme === "dark" ? <FaSun /> : <FaMoon />}
          </button>
        </div>
        <p className="modal-eyebrow">{eyebrow}</p>
        <h2 className="auth-title">{title}</h2>
        <p className="auth-subtitle">{subtitle}</p>
        {children}
      </div>
    </div>
  );
};

export default AuthLayout;
