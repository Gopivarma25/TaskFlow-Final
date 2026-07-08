import React from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

const PrivateRoute = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return <p className="loading-text">Loading your workspace…</p>;
  }

  if (!user) return <Navigate to="/login" replace />;

  return children;
};

export default PrivateRoute;
