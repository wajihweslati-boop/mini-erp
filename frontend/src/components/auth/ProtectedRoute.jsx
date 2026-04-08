import React from "react";
import { Navigate, Outlet } from "react-router-dom";

// Simuler l'état d'authentification (à remplacer par votre contexte/auth)
const isAuthenticated = () => {
  return localStorage.getItem("token") !== null;
};

const ProtectedRoute = ({ children }) => {
  if (!isAuthenticated()) {
    // Rediriger vers login si non authentifié
    return <Navigate to="/login" replace />;
  }

  // Si children existent, les rendre, sinon rendre Outlet
  return children ? children : <Outlet />;
};

export default ProtectedRoute;