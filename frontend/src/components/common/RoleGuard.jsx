import React from 'react';
import { Navigate } from 'react-router-dom';

const RoleGuard = ({ children, allowedRoles }) => {
  // Récupérer l'utilisateur connecté
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const userRole = user.role || 'commercial';

  // Vérifier si le rôle de l'utilisateur est autorisé
  if (allowedRoles.includes(userRole)) {
    return children;
  }

  // Sinon, rediriger vers une page d'accès refusé ou dashboard
  return <Navigate to="/dashboard" replace />;
};

export default RoleGuard;